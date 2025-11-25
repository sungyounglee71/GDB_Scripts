# ============================================================================
# MIT License
# ============================================================================
# Copyright (c) 2025 Lee SungYoung (sungyoung.lee@lge.com)
#
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.
# ============================================================================
#
# ============================================================================
# Cortex-M4 Smart Integrated Analysis and Automation
# ============================================================================
# Phase 4: Integrated Diagnosis and Automation
# Smart analysis with automatic phase detection and integrated diagnostics
#
# [WARNING] TARGET-SPECIFIC TAILORING REQUIRED [WARNING]
# ============================================================================
# This file provides smart integrated analysis functions that automatically
# detect the system phase (Pre-RTOS vs Post-RTOS) and perform appropriate
# analysis. These functions depend on:
#
# 1. Phase 1 functions (from cm4_freertos.gs):
#    - detect_rtos_phase
#    - detect_context
#    - get_active_stack
#
# 2. Phase 2 functions (from cm4_freertos.gs):
#    - analyze_fault_pre_rtos
#    - analyze_stack_pre_rtos
#    - verify_init_sequence
#
# 3. Phase 3 functions (from cm4_freertos.gs):
#    - analyze_fault_post_rtos
#    - analyze_tasks
#    - check_task_stacks
#    - analyze_sync_objects
#    - analyze_scheduler
#
# 4. Utility functions (from cm4_utils.gs):
#    - show_scb
#    - show_fault_status
#    - dump_mem
#
# ============================================================================
# Phase 4.1: Smart Integrated Analysis
# ============================================================================

# Smart fault analysis with automatic phase detection
define analyze_fault_smart
    printf "\n=== Fault Analysis ===\n"
    
    # Step 1: Detect RTOS phase
    detect_rtos_phase
    set $detected_phase = $rtos_started
    
    # Step 2: Detect execution context
    detect_context
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    # Step 3: Perform phase-appropriate fault analysis
    if $detected_phase == 0
        analyze_fault_pre_rtos
    else
        analyze_fault_post_rtos
    end
    
    # Step 4: Common fault information
    
    # IPSR-based fault type identification
    if $isr_number == 3
        printf "Fault Type: HardFault\n"
        set $fault_type = 3
    else
        if $isr_number == 4
            printf "Fault Type: MemManage Fault\n"
            set $fault_type = 4
        else
            if $isr_number == 5
                printf "Fault Type: BusFault\n"
                set $fault_type = 5
            else
                if $isr_number == 6
                    printf "Fault Type: UsageFault\n"
                    set $fault_type = 6
                else
                    printf "Fault Type: Other Exception (ISR #%d)\n", $isr_number
                    set $fault_type = $isr_number
                end
            end
        end
    end
    
    # Register state
    printf "PC=0x%08x LR=0x%08x SP=0x%08x\n", $pc, $lr, $sp
    printf "Phase: "
    if $detected_phase == 0
        printf "Pre-RTOS\n"
    else
        if $detected_phase == 1
            printf "Post-RTOS\n"
        else
            printf "FreeRTOS not detected\n"
        end
    end
    printf "Execution Mode: "
    if $is_handler_mode == 0
        printf "Thread Mode\n"
    else
        printf "Handler Mode (ISR #%d)\n", $isr_number
    end
    printf "Fault Type: ISR #%d\n", $isr_number
    printf "PC = 0x%08x\n", $pc
    printf "SP = 0x%08x\n", $sp
    
    printf "\nNext steps:\n"
    if $detected_phase == 0
        printf "  - Use 'analyze_stack_pre_rtos' for detailed stack analysis\n"
        printf "  - Use 'verify_init_sequence' to check initialization\n"
        printf "  - Use 'check_hardware_config' to verify hardware setup\n"
    else
        printf "  - Use 'analyze_tasks' to check all tasks\n"
        printf "  - Use 'check_task_stacks' to verify task stacks\n"
        printf "  - Use 'analyze_sync_objects' to check synchronization\n"
        printf "  - Use 'analyze_scheduler' to check scheduler status\n"
    end
    printf "  - Use 'diagnose_fault_cause' for in-depth fault cause analysis\n"
end
document analyze_fault_smart
Smart fault analysis with automatic phase detection.
This function automatically:
  1. Detects RTOS phase (Pre-RTOS vs Post-RTOS)
  2. Detects execution context (Thread vs Handler mode)
  3. Performs phase-appropriate fault analysis
  4. Provides common fault information
  5. Suggests next steps based on detected phase

This is a convenience function that combines:
  - detect_rtos_phase (automatic detection)
  - analyze_fault_pre_rtos (if Pre-RTOS)
  - analyze_fault_post_rtos (if Post-RTOS)

[Requires stopped target] - Reads registers and memory.
[WARNING] TAILORING: FreeRTOS symbol names may need adjustment.
Note: This function requires Phase 1-3 functions to be loaded.
end

# Smart stack analysis with automatic phase detection
define analyze_stack_smart
    printf "\n=== Stack Analysis ===\n"
    
    # Step 1: Detect RTOS phase
    detect_rtos_phase
    set $detected_phase = $rtos_started
    
    # Step 2: Detect execution context
    detect_context
    # $is_handler_mode, $active_stack_type, $rtos_phase variables are set by detect_context
    # Also get ISR number for information
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    set $active_sp = (unsigned int)$sp
    # Get pxCurrentTCB_value for Post-RTOS analysis
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    printf "Active SP = 0x%08x\n", $active_sp
    
    # Step 3: Phase-appropriate stack analysis
    if $detected_phase == 0
        printf "Calling Pre-RTOS stack analysis...\n"
        printf "\n"
        analyze_stack_pre_rtos
    else
        printf "Post-RTOS stack analysis:\n"
        printf "\n"
        
        if $active_stack_type == 1
            # Task stack (PSP)
            printf "--- Task Stack Analysis (PSP) ---\n"
            printf "PSP (current SP) = 0x%08x\n", $active_sp
            
            # Get current task TCB
            set $current_tcb = $pxCurrentTCB_value
            printf "Current Task TCB: 0x%08x\n", $current_tcb
            
            # Read TCB fields using configuration offsets
            set $pxTopOfStack = *(void**)((char *)$current_tcb + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
            printf "Task Stack Top (from TCB) = 0x%08x\n", $pxTopOfStack
            
            # Stack usage calculation
            if $pxTopOfStack < $active_sp
                set $stack_used = $active_sp - $pxTopOfStack
                printf "Stack Used: %d bytes\n", $stack_used
            else
                printf "[WARNING]  WARNING: Stack top >= current SP (unusual)\n"
            end
            
            # Stack content dump (top 16 words)
            printf "\n--- Task Stack Content (top 16 words from PSP) ---\n"
            printf "Address    Value\n"
            set $stack_addr = $active_sp
            set $i = 0
            while $i < 16
                set $stack_value = *(uint32_t*)$stack_addr
                printf "0x%08x:  0x%08x\n", $stack_addr, $stack_value
                set $stack_addr = (char *)$stack_addr + 4
                set $i = $i + 1
            end
            
            printf "\nFor detailed task stack analysis, use:\n"
            printf "  check_task_stacks  - Check all task stacks for overflow\n"
            printf "  show_task_info <TCB_address>  - Show detailed task information\n"
        else
            # Interrupt stack (MSP)
            printf "--- Interrupt Stack Analysis (MSP) ---\n"
            printf "MSP (current SP) = 0x%08x\n", $active_sp
            
            # Interrupt stack content dump
            printf "\n--- Interrupt Stack Content (top 16 words from MSP) ---\n"
            printf "Address    Value\n"
            set $stack_addr = $active_sp
            set $i = 0
            while $i < 16
                set $stack_value = *(uint32_t*)$stack_addr
                printf "0x%08x:  0x%08x\n", $stack_addr, $stack_value
                set $stack_addr = (char *)$stack_addr + 4
                set $i = $i + 1
            end
            
            printf "\nNote: In interrupt context, task stack is stored in PSP register.\n"
            printf "Check PSP register value to see task stack.\n"
        end
    end
    
    # Summary
    printf "\n=== Smart Stack Analysis Summary ===\n"
    printf "Detected Phase: "
    if $detected_phase == 0
        printf "Pre-RTOS\n"
    else
        if $detected_phase == 1
            printf "Post-RTOS\n"
        else
            printf "FreeRTOS not detected\n"
        end
    end
    printf "Execution Mode: "
    if $is_handler_mode == 0
        printf "Thread Mode\n"
    else
        printf "Handler Mode (ISR #%d)\n", $isr_number
    end
    printf "Active Stack: "
    if $active_stack_type == 1
        printf "PSP (Task Stack)\n"
    else
        printf "MSP (Interrupt Stack)\n"
    end
    printf "Active SP = 0x%08x\n", $active_sp
    
    printf "\nNext steps:\n"
    if $detected_phase == 0
        printf "  - Review stack content for corruption patterns\n"
        printf "  - Check stack boundary (_estack symbol)\n"
        printf "  - Verify initialization function call stack\n"
    else
        printf "  - Use 'check_task_stacks' for all task stacks\n"
        printf "  - Use 'show_task_info <TCB_address>' for specific task\n"
        printf "  - Check for stack overflow markers\n"
    end
end
document analyze_stack_smart
Smart stack analysis with automatic phase detection.
This function automatically:
  1. Detects RTOS phase (Pre-RTOS vs Post-RTOS)
  2. Detects execution context (Thread vs Handler mode)
  3. Determines active stack (MSP vs PSP)
  4. Performs phase-appropriate stack analysis
  5. Provides stack content dump

For Pre-RTOS: Uses analyze_stack_pre_rtos (MSP only)
For Post-RTOS: Analyzes task stack (PSP) or interrupt stack (MSP) based on context

[Requires stopped target] - Reads registers, TCB structure, and memory.
[WARNING] TAILORING: FreeRTOS symbol names and TCB offsets may need adjustment.
Note: This function requires Phase 1-3 functions to be loaded.
end

# Integrated system analysis
define analyze_system
    printf "\n=== Integrated System Analysis ===\n"
    printf "Comprehensive system-wide analysis...\n"
    printf "\n"
    
    # Step 1: Phase detection
    printf "--- Step 1: System Phase Detection ---\n"
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "System Phase: Pre-RTOS (FreeRTOS not started)\n"
        set $detected_phase = 0
    else
        printf "System Phase: Post-RTOS (FreeRTOS running)\n"
        printf "Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        set $detected_phase = 1
    end
    
    # Step 2: Context detection
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    if $isr_number == 0
        printf "Execution Mode: Thread Mode\n"
    else
        printf "Execution Mode: Handler Mode (Exception/Interrupt)\n"
        printf "ISR Number: %d\n", $isr_number
    end
    
    # Step 3: Fault status
    if $isr_number >= 3 && $isr_number <= 6
        if $isr_number == 3
            printf "Active Fault: HardFault\n"
        else
            if $isr_number == 4
                printf "Active Fault: MemManage Fault\n"
            else
                if $isr_number == 5
                    printf "Active Fault: BusFault\n"
                else
                    if $isr_number == 6
                        printf "Active Fault: UsageFault\n"
                    end
                end
            end
        end
        
        # Read fault status registers
        set $cfsr = *(uint32_t*)0xE000ED28
        printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
        
        if $isr_number == 3
            set $hfsr = *(uint32_t*)0xE000ED2C
            printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
        end
    else
        printf "No active Fault (ISR_NUMBER = %d)\n", $isr_number
    end
    
    # Step 4: Stack status
    set $spsel = ($control >> 1) & 1
    
    if $isr_number == 0
        if $spsel == 1
            printf "Active Stack: PSP (Task stack)\n"
        else
            printf "Active Stack: MSP (Thread mode, but using MSP)\n"
        end
    else
        printf "Active Stack: MSP (Handler mode always uses MSP)\n"
    end
    printf "SP = 0x%08x\n", $sp
    
    # Step 5: Memory status
    printf "PC = 0x%08x", $pc
        if $pc >= $CONFIG_FLASH_START && $pc < $CONFIG_FLASH_END
            printf " [OK]\n"
        else
            printf " [Invalid]\n"
        end
    
    printf "SP = 0x%08x", $sp
        if $sp >= $CONFIG_SRAM_START && $sp < $CONFIG_SRAM_END
            printf " [OK]\n"
        else
            printf " [Invalid]\n"
        end
    
    printf "LR = 0x%08x", $lr
        if $lr >= $CONFIG_FLASH_START && $lr < $CONFIG_FLASH_END
            printf " [OK]\n"
        else
            printf " [Invalid]\n"
        end
    
    # Step 6: Phase-specific analysis
    
    if $detected_phase == 0
        printf "Pre-RTOS specific analysis:\n"
        printf "  - Initialization sequence verification\n"
        printf "  - Hardware configuration check\n"
        printf "\nUse the following commands for detailed analysis:\n"
        printf "  verify_init_sequence  - Verify initialization sequence\n"
        printf "  check_hardware_config - Check hardware configuration\n"
        printf "  analyze_stack_pre_rtos - Detailed stack analysis\n"
    else
        printf "Post-RTOS specific analysis:\n"
        printf "  - Task status\n"
        printf "  - Scheduler status\n"
        printf "  - Synchronization objects\n"
        printf "\nUse the following commands for detailed analysis:\n"
        printf "  analyze_tasks  - Analyze all tasks\n"
        printf "  analyze_scheduler  - Analyze scheduler status\n"
        printf "  analyze_sync_objects  - Analyze synchronization objects\n"
        printf "  check_task_stacks  - Check all task stacks\n"
    end
    
    # Summary
    printf "System Phase: "
    if $detected_phase == 0
        printf "Pre-RTOS\n"
    else
        printf "Post-RTOS\n"
    end
    printf "Execution Mode: "
    if $isr_number == 0
        printf "Thread Mode\n"
    else
        printf "Handler Mode (ISR #%d)\n", $isr_number
    end
    if $isr_number >= 3 && $isr_number <= 6
        printf "Active Fault: ISR #%d\n", $isr_number
    else
        printf "Active Fault: None\n"
    end
    printf "PC = 0x%08x\n", $pc
    printf "SP = 0x%08x\n", $sp
    printf "LR = 0x%08x\n", $lr
    
    printf "\nFor comprehensive fault analysis, use:\n"
    printf "  analyze_fault_smart  - Smart fault analysis with auto-detection\n"
    printf "  diagnose_fault_cause  - In-depth fault cause analysis\n"
end
document analyze_system
Integrated system-wide analysis.
This function provides a comprehensive overview of the entire system:
  1. System phase detection (Pre-RTOS vs Post-RTOS)
  2. Execution context (Thread vs Handler mode)
  3. Fault status (if any active fault)
  4. Stack status (MSP vs PSP)
  5. Memory status (basic address range validation)
  6. Phase-specific analysis guidance

This is a high-level overview function that provides a quick system status
and guides you to appropriate detailed analysis functions.

[Requires stopped target] - Reads registers and memory.
[WARNING] TAILORING: FreeRTOS symbol names may need adjustment.
Note: This function requires Phase 1-3 functions to be loaded.
end

# ============================================================================
# Phase 4.3: Professional Fault Cause Analysis
# ============================================================================

# Professional fault cause diagnosis
define diagnose_fault_cause
    printf "\n=== Fault Diagnosis ===\n"
    
    # Step 1: Fault type identification
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    if $isr_number == 3
        printf "Fault Type: HardFault\n"
        set $fault_type = 3
    else
        if $isr_number == 4
            printf "Fault Type: MemManage Fault\n"
            set $fault_type = 4
        else
            if $isr_number == 5
                printf "Fault Type: BusFault\n"
                set $fault_type = 5
            else
                if $isr_number == 6
                    printf "Fault Type: UsageFault\n"
                    set $fault_type = 6
                else
                    printf "[WARNING]  No active Fault detected (ISR_NUMBER = %d)\n", $isr_number
                    printf "This function is designed for active fault analysis.\n"
                    printf "If you're not in a fault handler, this analysis may not be applicable.\n"
                    set $fault_type = 0
                end
            end
        end
    end
    
    if $fault_type == 0
        printf "\nExiting diagnosis - no active fault detected.\n"
    else
        # Step 2: Read fault status registers
        # Step 2: Fault status register analysis
        set $cfsr = *(uint32_t*)0xE000ED28
        printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
        
        # Step 3: Fault-specific analysis
        if $fault_type == 3
            # HardFault analysis
            # Step 3: HardFault cause analysis
            set $hfsr = *(uint32_t*)0xE000ED2C
            printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
            
            # Check FORCED bit
            if (($hfsr >> 30) & 1) == 1
                printf "HardFault: FORCED\n"
                printf "This HardFault was forced by another fault (MemManage, BusFault, or UsageFault).\n"
                printf "Analyzing root cause from CFSR...\n"
                printf "\n"
                
                # Analyze root cause from CFSR
                set $mmfsr = $cfsr & 0xFF
                set $bfsr = ($cfsr >> 8) & 0xFF
                set $ufsr = ($cfsr >> 16) & 0xFFFF
                
                if $mmfsr != 0
                    printf "Root Cause: MemManage Fault\n"
                    printf "MMFSR = 0x%02x\n", $mmfsr
                    if (($mmfsr >> 0) & 1) == 1
                        printf "  IACCVIOL = 1: Instruction access violation\n"
                    end
                    if (($mmfsr >> 1) & 1) == 1
                        printf "  DACCVIOL = 1: Data access violation\n"
                    end
                    if (($mmfsr >> 3) & 1) == 1
                        printf "  MUNSTKERR = 1: Unstacking error\n"
                    end
                    if (($mmfsr >> 4) & 1) == 1
                        printf "  MSTKERR = 1: Stacking error\n"
                    end
                    if (($mmfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "  MMARVALID = 1: MMFAR = 0x%08x\n", $mmfar
                        printf "  Use 'dump_fault_address 0x%08x' to dump memory\n", $mmfar
                        printf "  Use 'analyze_fault_address 0x%08x' for detailed analysis\n", $mmfar
                    end
                end
                
                if $bfsr != 0
                    printf "\nRoot Cause: BusFault\n"
                    printf "BFSR = 0x%02x\n", $bfsr
                    if (($bfsr >> 0) & 1) == 1
                        printf "  IBUSERR = 1: Instruction bus error\n"
                    end
                    if (($bfsr >> 1) & 1) == 1
                        printf "  PRECISERR = 1: Precise data bus error\n"
                    end
                    if (($bfsr >> 2) & 1) == 1
                        printf "  IMPRECISERR = 1: Imprecise data bus error\n"
                    end
                    if (($bfsr >> 7) & 1) == 1
                        set $bfar = *(uint32_t*)0xE000ED38
                        printf "  BFARVALID = 1: BFAR = 0x%08x\n", $bfar
                        printf "  Use 'dump_fault_address 0x%08x' to dump memory\n", $bfar
                        printf "  Use 'analyze_fault_address 0x%08x' for detailed analysis\n", $bfar
                    end
                    
                    # Imprecise fault인 경우 상세 분석 제안
                    if (($bfsr >> 2) & 1) == 1
                        printf "\n  Note: Imprecise fault detected\n"
                        printf "  Use 'analyze_imprecise_fault' for detailed analysis\n"
                    end
                end
                
                if $ufsr != 0
                    printf "\nRoot Cause: UsageFault\n"
                    printf "UFSR = 0x%04x\n", $ufsr
                    if (($ufsr >> 0) & 1) == 1
                        printf "  UNDEFINSTR = 1: Undefined instruction\n"
                    end
                    if (($ufsr >> 1) & 1) == 1
                        printf "  INVSTATE = 1: Invalid state (Thumb/ARM mode mismatch)\n"
                    end
                    if (($ufsr >> 2) & 1) == 1
                        printf "  INVPC = 1: Invalid PC (unaligned or invalid address)\n"
                    end
                    if (($ufsr >> 3) & 1) == 1
                        printf "  NOCP = 1: Coprocessor access error\n"
                    end
                    if (($ufsr >> 8) & 1) == 1
                        printf "  UNALIGNED = 1: Unaligned memory access\n"
                    end
                    if (($ufsr >> 9) & 1) == 1
                        printf "  DIVBYZERO = 1: Divide by zero\n"
                    end
                end
            else
                printf "HardFault: Direct (not forced)\n"
            end
            
            # Check VECTTBL bit
            if (($hfsr >> 1) & 1) == 1
                printf "HardFault: Vector table error\n"
                printf "VECTTBL = 1: Vector table read error\n"
                printf "Possible causes:\n"
                printf "  - Invalid vector table address (VTOR)\n"
                printf "  - Vector table in non-executable memory\n"
                printf "  - Vector table address not aligned to 512 bytes\n"
                printf "  - Memory access error when reading vector table\n"
            end
            
            # Check DEBUGEVT bit
            if (($hfsr >> 31) & 1) == 1
                printf "HardFault: Debug event\n"
                printf "DEBUGEVT = 1: Debug event caused HardFault\n"
                printf "This is typically a breakpoint or watchpoint trigger.\n"
            end
            
            # Stack pointer validity check
            # Stack pointer validity
            set $sp_value = (unsigned int)$sp
            printf "SP = 0x%08x\n", $sp_value
            if $sp_value >= $CONFIG_SRAM_START && $sp_value < $CONFIG_SRAM_END
                printf "  SP: OK\n"
            else
                printf "  SP: Invalid range\n"
                printf "  Possible stack corruption or invalid SP value\n"
            end
            
            # PC/LR validity check
            # PC/LR validity
            set $pc_value = $pc
            set $lr_value = $lr
            printf "PC=0x%08x", $pc_value
            if $pc_value >= $CONFIG_FLASH_START && $pc_value < $CONFIG_FLASH_END
                printf " [OK]\n"
            else
                printf " [Invalid]\n"
            end
            printf "LR=0x%08x", $lr_value
            if $lr_value >= $CONFIG_FLASH_START && $lr_value < $CONFIG_FLASH_END
                printf " [OK]\n"
            else
                printf " [Invalid]\n"
            end
            
        else
            if $fault_type == 4
                # MemManage Fault analysis
                printf "\n--- Step 3: MemManage Fault Cause Analysis ---\n"
                set $mmfsr = $cfsr & 0xFF
                printf "MMFSR (CFSR[7:0]) = 0x%02x\n", $mmfsr
                
                # Instruction/Data Access Violation
                if (($mmfsr >> 0) & 1) == 1
                    printf "\n[Instruction Access Violation]\n"
                    printf "IACCVIOL = 1: Instruction fetch from invalid memory region\n"
                    printf "Possible causes:\n"
                    printf "  - Executing code from non-executable memory (e.g., SRAM)\n"
                    printf "  - PC pointing to invalid/unmapped memory\n"
                    printf "  - MPU violation (if MPU enabled)\n"
                    printf "  - Memory protection violation\n"
                end
                
                if (($mmfsr >> 1) & 1) == 1
                    printf "\n[Data Access Violation]\n"
                    printf "DACCVIOL = 1: Data access to invalid memory region\n"
                    printf "Possible causes:\n"
                    printf "  - Accessing read-only memory (e.g., Flash) for write\n"
                    printf "  - Accessing invalid/unmapped memory\n"
                    printf "  - MPU violation (if MPU enabled)\n"
                    printf "  - Stack overflow (accessing beyond stack boundary)\n"
                    printf "  - NULL pointer dereference\n"
                    printf "  - Uninitialized pointer dereference\n"
                end
                
                # Stacking errors
                if (($mmfsr >> 3) & 1) == 1
                    printf "\n[Unstacking Error]\n"
                    printf "MUNSTKERR = 1: Error during exception return (unstacking)\n"
                    printf "Possible causes:\n"
                    printf "  - Stack corruption during exception entry\n"
                    printf "  - Invalid stack pointer during exception return\n"
                    printf "  - Stack pointer in non-readable memory\n"
                end
                
                if (($mmfsr >> 4) & 1) == 1
                    printf "\n[Stacking Error]\n"
                    printf "MSTKERR = 1: Error during exception entry (stacking)\n"
                    printf "Possible causes:\n"
                    printf "  - Stack pointer in non-writable memory\n"
                    printf "  - Stack overflow (stack pointer below stack base)\n"
                    printf "  - Invalid stack pointer alignment\n"
                end
                
                # MMFAR analysis
                if (($mmfsr >> 7) & 1) == 1
                    set $mmfar = *(uint32_t*)0xE000ED34
                    printf "\n[MMFAR Valid]\n"
                    printf "MMFAR = 0x%08x (Address that caused the fault)\n", $mmfar
                    printf "  Use 'dump_fault_address 0x%08x' to dump memory\n", $mmfar
                    printf "  Use 'analyze_fault_address 0x%08x' for detailed analysis\n", $mmfar
                else
                    printf "\n[MMFAR Not Valid]\n"
                    printf "MMARVALID = 0: MMFAR does not contain valid address\n"
                    printf "This may indicate an imprecise fault or stacking/unstacking error.\n"
                end
                
                # MPU check guidance
                printf "\n--- MPU Configuration Check ---\n"
                printf "If MPU is enabled, check MPU configuration:\n"
                printf "  Use 'analyze_mpu_config' to check MPU settings\n"
                printf "  - MPU region settings\n"
                printf "  - Memory access permissions\n"
                printf "  - Region base addresses and sizes\n"
                
            else
                if $fault_type == 5
                    # BusFault analysis
                    printf "\n--- Step 3: BusFault Cause Analysis ---\n"
                    set $bfsr = ($cfsr >> 8) & 0xFF
                    printf "BFSR (CFSR[15:8]) = 0x%02x\n", $bfsr
                    
                    # Instruction/Data Bus Error
                    if (($bfsr >> 0) & 1) == 1
                        printf "\n[Instruction Bus Error]\n"
                        printf "IBUSERR = 1: Instruction fetch bus error\n"
                        printf "Possible causes:\n"
                        printf "  - External memory access error\n"
                        printf "  - Memory controller error\n"
                        printf "  - Bus timeout\n"
                        printf "  - Invalid memory controller configuration\n"
                    end
                    
                    # Precise vs Imprecise
                    if (($bfsr >> 1) & 1) == 1
                        printf "\n[Precise Data Bus Error]\n"
                        printf "PRECISERR = 1: Precise data bus error\n"
                        printf "BFAR contains the exact address that caused the fault.\n"
                        if (($bfsr >> 7) & 1) == 1
                            set $bfar = *(uint32_t*)0xE000ED38
                            printf "BFAR = 0x%08x\n", $bfar
                            printf "  [INFO]  Use 'analyze_fault_address 0x%08x' for detailed address analysis\n", $bfar
                        end
                    end
                    
                    if (($bfsr >> 2) & 1) == 1
                        printf "\n[Imprecise Data Bus Error]\n"
                        printf "IMPRECISERR = 1: Imprecise data bus error\n"
                        printf "BFAR may not contain the exact fault address.\n"
                        printf "\nNote: Use 'analyze_imprecise_fault' for detailed analysis\n"
                    end
                    
                    # Stacking errors
                    if (($bfsr >> 3) & 1) == 1
                        printf "\n[Unstacking Bus Error]\n"
                        printf "UNSTKERR = 1: Bus error during exception return\n"
                    end
                    
                    if (($bfsr >> 4) & 1) == 1
                        printf "\n[Stacking Bus Error]\n"
                        printf "STKERR = 1: Bus error during exception entry\n"
                    end
                    
                    # BFAR analysis
                    if (($bfsr >> 7) & 1) == 1
                        set $bfar = *(uint32_t*)0xE000ED38
                        printf "\n[BFAR Valid]\n"
                        printf "BFAR = 0x%08x (Address that caused the fault)\n", $bfar
                        printf "  Use 'dump_fault_address 0x%08x' to dump memory\n", $bfar
                        printf "  Use 'analyze_fault_address 0x%08x' for detailed analysis\n", $bfar
                    else
                        printf "\n[BFAR Not Valid]\n"
                        printf "BFARVALID = 0: BFAR does not contain valid address\n"
                        if (($bfsr >> 2) & 1) == 1
                            printf "This indicates an imprecise fault.\n"
                            printf "  Use 'analyze_imprecise_fault' for detailed analysis\n"
                        end
                    end
                    
                else
                    if $fault_type == 6
                        # UsageFault analysis
                        printf "\n--- Step 3: UsageFault Cause Analysis ---\n"
                        set $ufsr = ($cfsr >> 16) & 0xFFFF
                        printf "UFSR (CFSR[31:16]) = 0x%04x\n", $ufsr
                        
                        if (($ufsr >> 0) & 1) == 1
                            printf "\n[Undefined Instruction]\n"
                            printf "UNDEFINSTR = 1: Undefined instruction executed\n"
                            printf "Possible causes:\n"
                            printf "  - Corrupted instruction in memory\n"
                            printf "  - Invalid instruction opcode\n"
                            printf "  - Instruction from corrupted code section\n"
                            printf "  - PC pointing to data instead of code\n"
                        end
                        
                        if (($ufsr >> 1) & 1) == 1
                            printf "\n[Invalid State]\n"
                            printf "INVSTATE = 1: Invalid state (Thumb/ARM mode mismatch)\n"
                            printf "Possible causes:\n"
                            printf "  - Attempting to execute ARM instruction in Thumb mode\n"
                            printf "  - LR bit[0] corruption (should be 1 for Thumb)\n"
                            printf "  - Invalid exception return\n"
                        end
                        
                        if (($ufsr >> 2) & 1) == 1
                            printf "\n[Invalid PC]\n"
                            printf "INVPC = 1: Invalid PC (unaligned or invalid address)\n"
                            printf "Possible causes:\n"
                            printf "  - PC not aligned to 2 bytes (Thumb mode)\n"
                            printf "  - PC pointing to invalid memory\n"
                            printf "  - PC corruption\n"
                        end
                        
                        if (($ufsr >> 3) & 1) == 1
                            printf "\n[Coprocessor Access Error]\n"
                            printf "NOCP = 1: Coprocessor access attempted but not available\n"
                            printf "Possible causes:\n"
                            printf "  - FPU instruction on non-FPU device\n"
                            printf "  - Coprocessor not enabled\n"
                        end
                        
                        if (($ufsr >> 8) & 1) == 1
                            printf "\n[Unaligned Access]\n"
                            printf "UNALIGNED = 1: Unaligned memory access\n"
                            printf "Possible causes:\n"
                            printf "  - Accessing word/halfword at unaligned address\n"
                            printf "  - Pointer corruption\n"
                            printf "  - Invalid memory access pattern\n"
                        end
                        
                        if (($ufsr >> 9) & 1) == 1
                            printf "\n[Divide by Zero]\n"
                            printf "DIVBYZERO = 1: Divide by zero in SDIV/UDIV instruction\n"
                            printf "Possible causes:\n"
                            printf "  - Division by zero in code\n"
                            printf "  - Unchecked divisor value\n"
                        end
                    end
                end
            end
        end
        
        # Step 4: Summary and recommendations
        printf "\n=== Fault Cause Diagnosis Summary ===\n"
        printf "Fault Type: ISR #%d\n", $fault_type
        printf "CFSR = 0x%08x\n", $cfsr
        
        printf "\nNext steps:\n"
        printf "  1. Use 'analyze_fault_address <address>' if MMFAR/BFAR is valid\n"
        printf "  2. Use 'suggest_fault_solution' for solution recommendations\n"
        printf "  3. Use 'recover_fault_context' to attempt context recovery\n"
        printf "  4. Review call stack (backtrace) for execution path\n"
        printf "  5. Check memory contents at fault address\n"
    end
end
document diagnose_fault_cause
Professional fault cause diagnosis with in-depth analysis.
This function provides comprehensive fault cause analysis:
  1. Fault type identification (HardFault, MemManage, BusFault, UsageFault)
  2. Detailed fault status register analysis
  3. Root cause pattern matching
  4. Contributing factor identification
  5. Address analysis guidance (if MMFAR/BFAR valid)

For HardFault:
  - Forced HardFault root cause identification
  - Vector table fault detection
  - Debug event detection
  - Stack pointer validity check
  - PC/LR validity check

For MemManage Fault:
  - Instruction/Data access violation distinction
  - MMFAR address analysis guidance
  - MPU configuration check guidance
  - Stack overflow possibility check

For BusFault:
  - Instruction/Data bus error distinction
  - Precise vs Imprecise fault distinction
  - BFAR address analysis guidance
  - External memory access error possibility

For UsageFault:
  - Undefined instruction detection
  - Invalid state (Thumb/ARM mode mismatch)
  - Invalid PC (unaligned address)
  - Coprocessor access error
  - Unaligned access
  - Divide by zero

[Requires stopped target] - Reads fault status registers and analyzes patterns.
Note: This function provides detailed analysis but requires manual interpretation
      of the results based on your specific system configuration.
end

# Fault address 주변 메모리 자동 덤프
define dump_fault_address
    if $argc == 1
        set $fault_addr = $arg0
        printf "\n=== Fault Address Memory Dump ===\n"
        printf "Fault Address: 0x%08x\n", $fault_addr
        printf "\n"
        
        # 메모리 영역 확인
        printf "Memory Region:\n"
        if $fault_addr >= $CONFIG_FLASH_START && $fault_addr < $CONFIG_FLASH_END
            printf "  Region: Flash (Code/Read-Only Data)\n"
            printf "  Range: 0x%08x - 0x%08x\n", $CONFIG_FLASH_START, $CONFIG_FLASH_END
        else
            if $fault_addr >= $CONFIG_SRAM_START && $fault_addr < $CONFIG_SRAM_END
                printf "  Region: SRAM (Data/RW)\n"
                printf "  Range: 0x%08x - 0x%08x\n", $CONFIG_SRAM_START, $CONFIG_SRAM_END
            else
                if $fault_addr >= $CONFIG_PERIPHERAL_START && $fault_addr < $CONFIG_PERIPHERAL_END
                    printf "  Region: Peripheral (MMIO)\n"
                    printf "  Range: 0x%08x - 0x%08x\n", $CONFIG_PERIPHERAL_START, $CONFIG_PERIPHERAL_END
                else
                    printf "  Region: Unknown/Invalid\n"
                end
            end
        end
        
        # 주변 메모리 덤프 (앞뒤 32바이트)
        printf "\nMemory Dump (0x%08x ± 32 bytes):\n", $fault_addr
        set $dump_start = $fault_addr - 32
        if $dump_start < 0
            set $dump_start = 0
        end
        
        dump_mem $dump_start 64
        
        # Fault address 위치 표시
        printf "\nFault Address Marker:\n"
        printf "  ...\n"
        printf "  0x%08x: <-- FAULT ADDRESS\n", $fault_addr
        printf "  ...\n"
        
        # 주소 값 분석
        printf "\nAddress Analysis:\n"
        if $fault_addr == 0
            printf "  NULL pointer detected\n"
        else
            if $fault_addr == 0xFFFFFFFF
                printf "  Invalid/uninitialized pointer detected\n"
            else
                printf "  Address value: 0x%08x\n", $fault_addr
                printf "  Use 'analyze_fault_address 0x%08x' for detailed analysis\n", $fault_addr
            end
        end
    else
        printf "Usage: dump_fault_address <address>\n"
        printf "  address: Fault address to dump (MMFAR or BFAR value)\n"
        printf "\nExample:\n"
        printf "  dump_fault_address 0x20001000\n"
        printf "  dump_fault_address $mmfar\n"
    end
end
document dump_fault_address
Dump memory around fault address for analysis.
[Requires stopped target] - Dumps 64 bytes (32 bytes before and after) around the fault address.
Useful for checking memory corruption or invalid data at fault location.
end

# Fault address deep analysis
define analyze_fault_address
    if $argc == 0
        printf "Usage: analyze_fault_address <address>\n"
        printf "  address: Fault address to analyze (MMFAR or BFAR value)\n"
        printf "\nExample:\n"
        printf "  analyze_fault_address 0x20001000\n"
        printf "  analyze_fault_address $mmfar\n"
        printf "\nNote: Use 'dump_fault_address <address>' to dump memory around the address\n"
    else
        printf "\n=== Fault Address Deep Analysis ===\n"
        
        set $fault_addr = $arg0
        printf "Fault Address: 0x%08x\n", $fault_addr
        printf "\n"
        
        # Step 1: Address validation
        printf "--- Step 1: Address Validation ---\n"
        
        if $fault_addr == 0
            printf "[NULL Pointer Detected]\n"
            printf "The fault address is 0x00000000 (NULL pointer).\n"
            printf "This strongly indicates a NULL pointer dereference.\n"
            printf "\nPossible causes:\n"
            printf "  - Uninitialized pointer used before assignment\n"
            printf "  - Pointer set to NULL but used without check\n"
            printf "  - Function returning NULL but caller not checking\n"
            printf "  - Memory allocation failure (malloc returned NULL)\n"
        else
            if $fault_addr == 0xFFFFFFFF
                printf "[Invalid Pointer Detected]\n"
                printf "The fault address is 0xFFFFFFFF (invalid/uninitialized pointer).\n"
                printf "This indicates an uninitialized or corrupted pointer.\n"
            else
                # Step 2: Memory region identification
                printf "--- Step 2: Memory Region Identification ---\n"
                
                set $is_flash = 0
                set $is_sram = 0
                set $is_peripheral = 0
                set $is_invalid = 1
                
                if $fault_addr >= $CONFIG_FLASH_START && $fault_addr < $CONFIG_FLASH_END
                    printf "Memory Region: Flash (Code/Read-Only Data)\n"
                    printf "Address Range: 0x%08x - 0x%08x (from config)\n", $CONFIG_FLASH_START, $CONFIG_FLASH_END
                    set $is_flash = 1
                    set $is_invalid = 0
                else
                    if $fault_addr >= $CONFIG_SRAM_START && $fault_addr < $CONFIG_SRAM_END
                        printf "Memory Region: SRAM (Data/RW)\n"
                        printf "Address Range: 0x%08x - 0x%08x (from config)\n", $CONFIG_SRAM_START, $CONFIG_SRAM_END
                        set $is_sram = 1
                        set $is_invalid = 0
                    else
                        if $fault_addr >= $CONFIG_PERIPHERAL_START && $fault_addr < $CONFIG_PERIPHERAL_END
                            printf "Memory Region: Peripheral (MMIO)\n"
                            printf "Address Range: 0x%08x - 0x%08x (from config)\n", $CONFIG_PERIPHERAL_START, $CONFIG_PERIPHERAL_END
                            set $is_peripheral = 1
                            set $is_invalid = 0
                        else
                            printf "Memory Region: Unknown/Invalid\n"
                            printf "[WARNING]  Address is outside typical memory regions\n"
                        end
                    end
                end
                
                # Step 3: Address interpretation
                printf "\n--- Step 3: Address Interpretation ---\n"
                
                if $is_flash == 1
                    printf "Interpretation: Code/Read-Only Data Region\n"
                    printf "Possible scenarios:\n"
                    printf "  - Attempting to write to Flash (read-only)\n"
                    printf "  - Executing from Flash (if instruction access)\n"
                    printf "  - Reading constant data from Flash\n"
                    printf "\nIf this is a write access violation:\n"
                    printf "  - Check if code is trying to modify Flash\n"
                    printf "  - Verify memory protection settings\n"
                    printf "  - Check if address is in code section (should be read-only)\n"
                else
                    if $is_sram == 1
                        printf "Interpretation: Data/RW Region\n"
                        printf "Possible scenarios:\n"
                        printf "  - Stack overflow (accessing beyond stack boundary)\n"
                        printf "  - Buffer overflow\n"
                        printf "  - Uninitialized pointer\n"
                        printf "  - Heap corruption\n"
                        printf "\nStack overflow check:\n"
                        # [WARNING] TAILORING: Stack boundary symbol may need adjustment
                        printf "  - Check if address is below stack base (_estack)\n"
                        printf "  - Verify stack pointer (SP) is above this address\n"
                        printf "  - Check stack usage with 'analyze_stack_smart'\n"
                    else
                        if $is_peripheral == 1
                            printf "Interpretation: Peripheral (MMIO) Region\n"
                            printf "Possible scenarios:\n"
                            printf "  - Accessing unmapped peripheral\n"
                            printf "  - Incorrect peripheral address\n"
                            printf "  - Peripheral not enabled in clock configuration\n"
                        else
                            printf "Interpretation: Invalid/Unmapped Memory\n"
                            printf "Possible scenarios:\n"
                            printf "  - Accessing non-existent memory\n"
                            printf "  - Corrupted pointer value\n"
                            printf "  - Memory controller configuration error\n"
                        end
                    end
                end
                
                # Step 4: Memory content analysis (if accessible)
                printf "\n--- Step 4: Memory Content Analysis ---\n"
                printf "Attempting to read memory at fault address...\n"
                
                # Try to read memory (may fail if memory is not accessible)
                printf "Memory content at 0x%08x:\n", $fault_addr
                printf "  [WARNING]  Reading memory may fail if address is invalid\n"
                printf "  Use 'x/4xw 0x%08x' to manually inspect memory\n", $fault_addr
                
                # Step 5: Alignment check
                printf "\n--- Step 5: Alignment Check ---\n"
                set $alignment = $fault_addr % 4
                if $alignment == 0
                    printf "Address Alignment: 4-byte aligned [OK]\n"
                else
                    printf "Address Alignment: Not 4-byte aligned [WARNING]\n"
                    printf "Offset from 4-byte boundary: %d bytes\n", $alignment
                    printf "This may cause issues with word/halfword access.\n"
                end
            end
        end
        
        # Summary
        printf "\n=== Fault Address Analysis Summary ===\n"
        printf "Fault Address: 0x%08x\n", $fault_addr
        
        printf "\nNext steps:\n"
        printf "  1. Review memory region interpretation above\n"
        printf "  2. Check if address is in valid memory range\n"
        printf "  3. Verify pointer initialization and validity\n"
        printf "  4. Check stack boundaries if address is in SRAM\n"
        printf "  5. Review code that accesses this address\n"
        printf "  6. Use 'suggest_fault_solution' for solution recommendations\n"
    end
end
document analyze_fault_address
Deep analysis of fault address (MMFAR or BFAR).
This function provides comprehensive address analysis:
  1. Address validation (NULL, invalid, valid)
  2. Memory region identification (Flash, SRAM, Peripheral, Invalid)
  3. Address interpretation (code/data/stack/peripheral)
  4. Memory content analysis guidance
  5. Alignment check

Usage: analyze_fault_address <address>
  address: Fault address to analyze (typically MMFAR or BFAR value)

[Requires stopped target] - Attempts to read and analyze memory at fault address.
[WARNING] TAILORING: Stack boundary symbol (_estack) may need adjustment.
Note: Memory read may fail if address is invalid or not accessible.
end

# Fault solution suggestions based on cause analysis
define suggest_fault_solution
    printf "\n=== Fault Solution Suggestions ===\n"
    printf "Providing solution recommendations based on fault analysis...\n"
    printf "\n"
    
    # Step 1: Identify fault type
    printf "--- Step 1: Fault Type Identification ---\n"
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    if $isr_number == 3
        printf "Fault Type: HardFault\n"
        set $fault_type = 3
    else
        if $isr_number == 4
            printf "Fault Type: MemManage Fault\n"
            set $fault_type = 4
        else
            if $isr_number == 5
                printf "Fault Type: BusFault\n"
                set $fault_type = 5
            else
                if $isr_number == 6
                    printf "Fault Type: UsageFault\n"
                    set $fault_type = 6
                else
                    printf "[WARNING]  No active Fault detected (ISR_NUMBER = %d)\n", $isr_number
                    printf "Run 'diagnose_fault_cause' first to identify the fault.\n"
                    set $fault_type = 0
                end
            end
        end
    end
    
    if $fault_type == 0
        printf "\nExiting - no active fault detected.\n"
        printf "Use 'diagnose_fault_cause' to identify the fault first.\n"
    else
        # Step 2: Read fault status for detailed recommendations
        set $cfsr = *(uint32_t*)0xE000ED28
        printf "CFSR = 0x%08x\n", $cfsr
        
        # Step 3: Provide fault-specific solutions
        printf "\n--- Step 2: Recommended Solutions (Priority Order) ---\n"
        
        if $fault_type == 3
            # HardFault solutions
            printf "\n[HardFault Solutions]\n"
            set $hfsr = *(uint32_t*)0xE000ED2C
            
            if (($hfsr >> 30) & 1) == 1
                printf "\n1. [HIGH PRIORITY] Forced HardFault - Identify Root Cause\n"
                printf "   - Run 'diagnose_fault_cause' to identify root fault (MemManage/BusFault/UsageFault)\n"
                printf "   - Address the root cause fault (see solutions below)\n"
            end
            
            if (($hfsr >> 1) & 1) == 1
                printf "\n2. [HIGH PRIORITY] Vector Table HardFault\n"
                printf "   - Verify VTOR register points to valid vector table\n"
                printf "   - Check vector table is in executable memory (Flash)\n"
                printf "   - Verify vector table address is aligned to 512 bytes\n"
                printf "   - Check vector table content is valid\n"
            end
            
            printf "\n3. [MEDIUM PRIORITY] Stack Pointer Validation\n"
            printf "   - Verify SP is in valid SRAM range\n"
            printf "   - Check for stack corruption\n"
            printf "   - Use 'analyze_stack_smart' for detailed stack analysis\n"
            
            printf "\n4. [MEDIUM PRIORITY] PC/LR Validation\n"
            printf "   - Verify PC and LR are in valid Flash range\n"
            printf "   - Check for code corruption\n"
            printf "   - Review call stack (backtrace)\n"
            
        else
            if $fault_type == 4
                # MemManage Fault solutions
                printf "\n[MemManage Fault Solutions]\n"
                set $mmfsr = $cfsr & 0xFF
                
                if (($mmfsr >> 0) & 1) == 1
                    printf "\n1. [HIGH PRIORITY] Instruction Access Violation\n"
                    printf "   - Verify PC is pointing to executable memory (Flash)\n"
                    printf "   - Check for code corruption\n"
                    printf "   - Verify MPU settings (if MPU enabled)\n"
                    printf "   - Check if code is trying to execute from SRAM (may need MPU configuration)\n"
                end
                
                if (($mmfsr >> 1) & 1) == 1
                    printf "\n2. [HIGH PRIORITY] Data Access Violation\n"
                    if (($mmfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "   - Analyze fault address: 'analyze_fault_address 0x%08x'\n", $mmfar
                    end
                    printf "   - Check for NULL pointer dereference\n"
                    printf "   - Verify pointer initialization\n"
                    printf "   - Check for stack overflow (if address is in SRAM)\n"
                    printf "   - Verify memory protection settings\n"
                    printf "   - Check MPU configuration (if MPU enabled)\n"
                end
                
                if (($mmfsr >> 3) & 1) == 1 || (($mmfsr >> 4) & 1) == 1
                    printf "\n3. [HIGH PRIORITY] Stacking/Unstacking Error\n"
                    printf "   - Check stack pointer validity\n"
                    printf "   - Verify stack is in writable memory\n"
                    printf "   - Check for stack corruption\n"
                    printf "   - Use 'analyze_stack_smart' for detailed analysis\n"
                end
                
                printf "\n4. [MEDIUM PRIORITY] MPU Configuration (if MPU enabled)\n"
                printf "   - Review MPU region settings\n"
                printf "   - Verify memory access permissions\n"
                printf "   - Check region base addresses and sizes\n"
                printf "   - Use 'show_scb' to check MPU configuration\n"
                
            else
                if $fault_type == 5
                    # BusFault solutions
                    printf "\n[BusFault Solutions]\n"
                    set $bfsr = ($cfsr >> 8) & 0xFF
                    
                    if (($bfsr >> 0) & 1) == 1
                        printf "\n1. [HIGH PRIORITY] Instruction Bus Error\n"
                        printf "   - Check external memory configuration\n"
                        printf "   - Verify memory controller settings\n"
                        printf "   - Check for bus timeout issues\n"
                        printf "   - Review memory timing parameters\n"
                    end
                    
                    if (($bfsr >> 1) == 1) || (($bfsr >> 2) & 1) == 1
                        printf "\n2. [HIGH PRIORITY] Data Bus Error\n"
                        if (($bfsr >> 7) & 1) == 1
                            set $bfar = *(uint32_t*)0xE000ED38
                            printf "   - Analyze fault address: 'analyze_fault_address 0x%08x'\n", $bfar
                        end
                        printf "   - Check external memory access\n"
                        printf "   - Verify memory controller configuration\n"
                        printf "   - Check for write buffer issues (imprecise fault)\n"
                        printf "   - Review cache configuration (if applicable)\n"
                    end
                    
                    if (($bfsr >> 3) & 1) == 1 || (($bfsr >> 4) & 1) == 1
                        printf "\n3. [HIGH PRIORITY] Stacking/Unstacking Bus Error\n"
                        printf "   - Check stack pointer validity\n"
                        printf "   - Verify stack memory is accessible\n"
                        printf "   - Check for memory controller errors\n"
                    end
                    
                else
                    if $fault_type == 6
                        # UsageFault solutions
                        printf "\n[UsageFault Solutions]\n"
                        set $ufsr = ($cfsr >> 16) & 0xFFFF
                        
                        if (($ufsr >> 0) & 1) == 1
                            printf "\n1. [HIGH PRIORITY] Undefined Instruction\n"
                            printf "   - Check for code corruption\n"
                            printf "   - Verify instruction opcode is valid\n"
                            printf "   - Check if PC is pointing to data instead of code\n"
                            printf "   - Review memory content at PC address\n"
                        end
                        
                        if (($ufsr >> 1) & 1) == 1
                            printf "\n2. [HIGH PRIORITY] Invalid State (Thumb/ARM Mode Mismatch)\n"
                            printf "   - Verify LR bit[0] is set to 1 (Thumb mode)\n"
                            printf "   - Check exception return sequence\n"
                            printf "   - Verify code is compiled for Thumb mode (Cortex-M4)\n"
                        end
                        
                        if (($ufsr >> 2) & 1) == 1
                            printf "\n3. [HIGH PRIORITY] Invalid PC (Unaligned Address)\n"
                            printf "   - Verify PC is aligned to 2 bytes (Thumb mode)\n"
                            printf "   - Check for PC corruption\n"
                            printf "   - Review exception return sequence\n"
                        end
                        
                        if (($ufsr >> 3) & 1) == 1
                            printf "\n4. [MEDIUM PRIORITY] Coprocessor Access Error\n"
                            printf "   - Verify FPU is enabled (if using FPU instructions)\n"
                            printf "   - Check device supports FPU (if applicable)\n"
                            printf "   - Review coprocessor configuration\n"
                        end
                        
                        if (($ufsr >> 8) & 1) == 1
                            printf "\n5. [MEDIUM PRIORITY] Unaligned Access\n"
                            printf "   - Check pointer alignment before access\n"
                            printf "   - Verify memory access patterns\n"
                            printf "   - Review code that performs memory access\n"
                        end
                        
                        if (($ufsr >> 9) & 1) == 1
                            printf "\n6. [HIGH PRIORITY] Divide by Zero\n"
                            printf "   - Add divisor validation before division\n"
                            printf "   - Check for uninitialized divisor variable\n"
                            printf "   - Review division operations in code\n"
                        end
                    end
                end
            end
        end
        
        # General recommendations
        printf "\n--- Step 3: General Recommendations ---\n"
        printf "\n1. [ALWAYS] Review Call Stack\n"
        printf "   - Use 'backtrace' to see execution path\n"
        printf "   - Identify function that caused the fault\n"
        printf "   - Review function parameters and local variables\n"
        
        printf "\n2. [ALWAYS] Check Memory Contents\n"
        printf "   - Inspect memory at fault address (if MMFAR/BFAR valid)\n"
        printf "   - Check stack contents for corruption\n"
        printf "   - Verify code section integrity\n"
        
        printf "\n3. [RECOMMENDED] Use Context Recovery\n"
        printf "   - Run 'recover_fault_context' to attempt recovery\n"
        printf "   - May help identify previous stack frame\n"
        
        printf "\n4. [RECOMMENDED] Phase-Specific Analysis\n"
        # Use configuration variable (set in cm4_config.gs)
        if $CONFIG_PXCURRENTTCB_ADDR == 0
            set $pxCurrentTCB_addr = &pxCurrentTCB
            set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
        else
            set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
        end
        set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
        if $pxCurrentTCB_value == 0
            printf "   - Use 'analyze_fault_pre_rtos' for Pre-RTOS analysis\n"
            printf "   - Use 'verify_init_sequence' to check initialization\n"
        else
            printf "   - Use 'analyze_fault_post_rtos' for Post-RTOS analysis\n"
            printf "   - Use 'analyze_tasks' to check all tasks\n"
            printf "   - Use 'check_task_stacks' to verify task stacks\n"
        end
        
        printf "\n5. [OPTIONAL] Enable Fault Handlers\n"
        printf "   - Enable MemManage, BusFault, UsageFault handlers for detailed analysis\n"
        printf "   - This allows catching faults before they escalate to HardFault\n"
        
        # Summary
        printf "\n=== Solution Summary ===\n"
        printf "Fault Type: ISR #%d\n", $fault_type
        printf "\nRecommended Action Order:\n"
        printf "  1. Identify root cause (diagnose_fault_cause)\n"
        printf "  2. Analyze fault address if available (analyze_fault_address)\n"
        printf "  3. Review call stack (backtrace)\n"
        printf "  4. Check memory contents\n"
        printf "  5. Apply specific solutions listed above\n"
        printf "  6. Test fix and verify fault is resolved\n"
    end
end
document suggest_fault_solution
Fault solution suggestions based on cause analysis.
This function provides prioritized solution recommendations:
  1. Fault type identification
  2. Fault-specific solutions (priority-ordered)
  3. General recommendations
  4. Action plan summary

Solutions are prioritized as:
  - HIGH PRIORITY: Critical issues that must be addressed first
  - MEDIUM PRIORITY: Important issues to address after high priority
  - ALWAYS: Steps that should be performed for any fault
  - RECOMMENDED: Helpful steps for comprehensive analysis
  - OPTIONAL: Additional steps that may be useful

[Requires stopped target] - Reads fault status registers to provide specific recommendations.
Note: Run 'diagnose_fault_cause' first for best results.
end

# Fault context recovery attempt
define recover_fault_context
    printf "\n=== Fault Context Recovery Attempt ===\n"
    printf "Attempting to recover fault context and previous stack frame...\n"
    printf "\n"
    
    # Initialize variables to avoid "Invalid type combination" errors
    set $sp_valid = 0
    set $stacked_pc_valid = 0
    set $suspicious_count = 0
    
    # Step 1: Assess stack corruption
    printf "--- Step 1: Stack Corruption Assessment ---\n"
    set $sp_value = (unsigned int)$sp
    printf "Current SP = 0x%08x\n", $sp_value
    
    # Check SP validity
    if $sp_value >= $CONFIG_SRAM_START && $sp_value < $CONFIG_SRAM_END
        printf "SP Validity: [OK] SP is in SRAM range\n"
        set $sp_valid = 1
    else
        printf "SP Validity: [WARNING]  SP is outside typical SRAM range\n"
        set $sp_valid = 0
    end
    
    # Step 2: Analyze current stack frame
    printf "\n--- Step 2: Current Stack Frame Analysis ---\n"
    
    if $sp_valid == 1
        printf "Analyzing stack frame at SP...\n"
        printf "Stack frame structure (typical ARM Cortex-M4 exception entry):\n"
        printf "  SP+0x00: R0\n"
        printf "  SP+0x04: R1\n"
        printf "  SP+0x08: R2\n"
        printf "  SP+0x0C: R3\n"
        printf "  SP+0x10: R12\n"
        printf "  SP+0x14: LR (EXC_RETURN)\n"
        printf "  SP+0x18: PC (return address)\n"
        printf "  SP+0x1C: xPSR\n"
        printf "\n"
        
        # Read stacked registers
        set $stacked_r0 = *(uint32_t*)((char *)$sp_value + 0x00)
        set $stacked_r1 = *(uint32_t*)((char *)$sp_value + 0x04)
        set $stacked_r2 = *(uint32_t*)((char *)$sp_value + 0x08)
        set $stacked_r3 = *(uint32_t*)((char *)$sp_value + 0x0C)
        set $stacked_r12 = *(uint32_t*)((char *)$sp_value + 0x10)
        set $stacked_lr = *(uint32_t*)((char *)$sp_value + 0x14)
        set $stacked_pc = *(uint32_t*)((char *)$sp_value + 0x18)
        set $stacked_xpsr = *(uint32_t*)((char *)$sp_value + 0x1C)
        
        printf "Stacked Registers:\n"
        printf "  R0  = 0x%08x\n", $stacked_r0
        printf "  R1  = 0x%08x\n", $stacked_r1
        printf "  R2  = 0x%08x\n", $stacked_r2
        printf "  R3  = 0x%08x\n", $stacked_r3
        printf "  R12 = 0x%08x\n", $stacked_r12
        printf "  LR  = 0x%08x (EXC_RETURN)\n", $stacked_lr
        printf "  PC  = 0x%08x (return address)\n", $stacked_pc
        printf "  xPSR = 0x%08x\n", $stacked_xpsr
        
        # Validate stacked PC
        printf "\nStacked PC Validation:\n"
        if $stacked_pc >= $CONFIG_FLASH_START && $stacked_pc < $CONFIG_FLASH_END
            printf "  [OK] Stacked PC is in Flash range\n"
            set $stacked_pc_valid = 1
        else
            printf "  [WARNING]  Stacked PC is outside Flash range\n"
            set $stacked_pc_valid = 0
        end
        
        # Check EXC_RETURN value
        printf "\nEXC_RETURN Analysis:\n"
        printf "  EXC_RETURN = 0x%08x\n", $stacked_lr
        if ($stacked_lr & 0xFFFFFFF0) == 0xFFFFFFF0
            printf "  [OK] EXC_RETURN format is valid\n"
            if ($stacked_lr & 0x4) == 0
                printf "  Return to Thread mode\n"
            else
                printf "  Return to Handler mode\n"
            end
            if ($stacked_lr & 0x8) == 0
                printf "  Return to MSP\n"
            else
                printf "  Return to PSP\n"
            end
        else
            printf "  [WARNING]  EXC_RETURN format may be invalid\n"
        end
        
        # Step 3: Attempt to identify previous stack frame
        printf "\n--- Step 3: Previous Stack Frame Recovery ---\n"
        
        if $stacked_pc_valid == 1
            printf "Previous execution point (from stacked PC):\n"
            printf "  PC = 0x%08x\n", $stacked_pc
            printf "  [INFO]  This is the address where the fault occurred\n"
            printf "  [INFO]  Use 'info symbol 0x%08x' to identify the function\n", $stacked_pc
            printf "  [INFO]  Use 'list *0x%08x' to see source code\n", $stacked_pc
        else
            printf "[WARNING]  Cannot reliably identify previous execution point\n"
            printf "Stacked PC appears to be corrupted or invalid.\n"
        end
        
        # Step 4: Stack frame integrity check
        printf "\n--- Step 4: Stack Frame Integrity Check ---\n"
        
        # Check for suspicious patterns
        # Note: $suspicious_count is already initialized at function start
        
        if $stacked_r0 == 0xDEADBEEF || $stacked_r0 == 0xFFFFFFFF
            set $suspicious_count = $suspicious_count + 1
        end
        if $stacked_r1 == 0xDEADBEEF || $stacked_r1 == 0xFFFFFFFF
            set $suspicious_count = $suspicious_count + 1
        end
        if $stacked_pc == 0xDEADBEEF || $stacked_pc == 0xFFFFFFFF || $stacked_pc == 0
            set $suspicious_count = $suspicious_count + 1
        end
        
        if $suspicious_count > 0
            printf "[WARNING]  Found %d suspicious values in stacked registers\n", $suspicious_count
            printf "Stack frame may be corrupted.\n"
        else
            printf "[OK] Stack frame appears to be intact\n"
        end
        
        # Step 5: Recovery recommendations
        printf "\n--- Step 5: Recovery Recommendations ---\n"
        
        if $stacked_pc_valid == 1 && $suspicious_count == 0
            printf "[RECOVERY POSSIBLE]\n"
            printf "Stack frame appears to be intact. You can:\n"
            printf "  1. Examine the code at PC = 0x%08x\n", $stacked_pc
            printf "  2. Review function parameters (R0-R3, R12)\n"
            printf "  3. Check local variables in that function\n"
            printf "  4. Use 'backtrace' to see full call stack\n"
        else
            printf "[RECOVERY DIFFICULT]\n"
            printf "Stack frame appears to be corrupted or invalid.\n"
            printf "Recovery may not be possible.\n"
            printf "\nAlternative approaches:\n"
            printf "  1. Review fault status registers (CFSR, HFSR)\n"
            printf "  2. Check fault address (MMFAR/BFAR) if available\n"
            printf "  3. Review system logs or debug output\n"
            printf "  4. Reproduce fault with additional logging\n"
        end
        
    else
        printf "[WARNING]  Cannot analyze stack frame - SP is invalid\n"
        printf "Stack recovery is not possible with invalid SP.\n"
        printf "\nFocus on:\n"
        printf "  1. Identifying why SP became invalid\n"
        printf "  2. Checking fault status registers\n"
        printf "  3. Reviewing system state before fault\n"
    end
    
    # Summary
    printf "\n=== Context Recovery Summary ===\n"
    printf "SP Validity: "
    if $sp_valid == 1
        printf "[OK]\n"
    else
        printf "[INVALID]\n"
    end
    
    if $sp_valid == 1
        printf "Stacked PC: 0x%08x\n", $stacked_pc
        printf "Stack Frame Integrity: "
        if $suspicious_count == 0
            printf "[OK]\n"
        else
            printf "[CORRUPTED]\n"
        end
    end
    
    printf "\nNext steps:\n"
    if $sp_valid == 1 && $stacked_pc_valid == 1
        printf "  1. Examine code at stacked PC address\n"
        printf "  2. Review function that caused the fault\n"
        printf "  3. Check function parameters and local variables\n"
    end
    printf "  4. Use 'diagnose_fault_cause' for detailed fault analysis\n"
    printf "  5. Use 'suggest_fault_solution' for solution recommendations\n"
end
document recover_fault_context
Fault context recovery attempt.
This function attempts to recover the fault context:
  1. Stack corruption assessment
  2. Current stack frame analysis
  3. Previous stack frame recovery attempt
  4. Stack frame integrity check
  5. Recovery recommendations

The function analyzes the exception stack frame to identify:
  - Stacked registers (R0-R3, R12, LR, PC, xPSR)
  - Previous execution point (from stacked PC)
  - EXC_RETURN value analysis
  - Stack frame corruption indicators

[Requires stopped target] - Reads and analyzes exception stack frame.
Note: Recovery success depends on stack frame integrity.
If stack is corrupted, recovery may not be possible.
Note: Use 'show_fault_location' to automatically display source code location from stacked PC.
end

# Stacked PC를 이용한 소스 코드 위치 자동 표시
define show_fault_location
    # Stacked PC 읽기 (exception stack frame에서)
    set $stacked_pc = *(uint32_t*)((char *)$sp + 0x18)
    
    printf "\n=== Fault Location Analysis ===\n"
    printf "Stacked PC = 0x%08x\n", $stacked_pc
    printf "\n"
    
    # PC 유효성 검증
    if $stacked_pc >= $CONFIG_FLASH_START && $stacked_pc < $CONFIG_FLASH_END
        printf "PC Validation: [OK] In Flash range\n"
        set $pc_valid = 1
    else
        printf "PC Validation: [WARNING] Outside Flash range\n"
        set $pc_valid = 0
    end
    
    if $pc_valid == 1
        # 심볼 정보 자동 조회
        printf "\nSymbol Information:\n"
        info symbol $stacked_pc
        
        # 소스 코드 위치 표시 시도
        printf "\nSource Code Location:\n"
        list *$stacked_pc
        
        # 주변 명령어 디스어셈블리
        printf "\nDisassembly (around fault location):\n"
        disassemble $stacked_pc-16, $stacked_pc+16
        
        # Fault 발생 명령어 강조
        printf "\nFault Instruction:\n"
        printf "  0x%08x: <-- FAULT OCCURRED HERE\n", $stacked_pc
        x/1i $stacked_pc
    else
        printf "\nCannot display source code (invalid PC)\n"
        printf "Stack may be corrupted or PC is invalid\n"
    end
end
document show_fault_location
Display fault location using stacked PC from exception stack frame.
[Requires stopped target] - Reads stacked PC and displays symbol, source code, and disassembly.
Automatically shows where the fault occurred in source code.
end

# Imprecise Bus Fault 상세 분석
define analyze_imprecise_fault
    set $cfsr = *(uint32_t*)0xE000ED28
    set $bfsr = ($cfsr >> 8) & 0xFF
    set $imprecise = (($bfsr >> 2) & 1)
    
    printf "\n=== Imprecise Bus Fault Analysis ===\n"
    
    if $imprecise == 1
        printf "Imprecise Bus Fault Detected\n"
        printf "BFSR.IMPRECISERR = 1\n"
        printf "\n"
        
        printf "Analysis:\n"
        printf "  - BFAR may not contain exact fault address\n"
        printf "  - Fault occurred in write buffer or delayed operation\n"
        printf "  - Recent memory write operations may be the cause\n"
        printf "\n"
        
        # BFAR 상태 확인
        set $bfar_valid = (($bfsr >> 7) & 1)
        if $bfar_valid == 1
            set $bfar = *(uint32_t*)0xE000ED38
            printf "BFAR = 0x%08x (may not be exact fault address)\n", $bfar
            printf "Note: BFAR is valid but address may be approximate\n"
        else
            printf "BFARVALID = 0: BFAR does not contain valid address\n"
        end
        
        # 최근 스택 프레임 분석
        printf "\nRecent Stack Frames:\n"
        backtrace 10
        
        # Stacked registers에서 최근 메모리 접근 패턴 분석
        set $stacked_r0 = *(uint32_t*)((char *)$sp + 0x00)
        set $stacked_r1 = *(uint32_t*)((char *)$sp + 0x04)
        set $stacked_r2 = *(uint32_t*)((char *)$sp + 0x08)
        set $stacked_r3 = *(uint32_t*)((char *)$sp + 0x0C)
        set $stacked_r12 = *(uint32_t*)((char *)$sp + 0x10)
        
        printf "\nStacked Registers (may contain fault-related addresses):\n"
        printf "  R0  = 0x%08x\n", $stacked_r0
        printf "  R1  = 0x%08x\n", $stacked_r1
        printf "  R2  = 0x%08x\n", $stacked_r2
        printf "  R3  = 0x%08x\n", $stacked_r3
        printf "  R12 = 0x%08x\n", $stacked_r12
        
        # Stacked registers 값이 유효한 주소인지 확인
        printf "\nPossible Fault Addresses (from stacked registers):\n"
        if $stacked_r0 >= $CONFIG_SRAM_START && $stacked_r0 < $CONFIG_SRAM_END
            printf "  R0 = 0x%08x [Possible SRAM address]\n", $stacked_r0
        end
        if $stacked_r1 >= $CONFIG_SRAM_START && $stacked_r1 < $CONFIG_SRAM_END
            printf "  R1 = 0x%08x [Possible SRAM address]\n", $stacked_r1
        end
        if $stacked_r2 >= $CONFIG_SRAM_START && $stacked_r2 < $CONFIG_SRAM_END
            printf "  R2 = 0x%08x [Possible SRAM address]\n", $stacked_r2
        end
        if $stacked_r3 >= $CONFIG_SRAM_START && $stacked_r3 < $CONFIG_SRAM_END
            printf "  R3 = 0x%08x [Possible SRAM address]\n", $stacked_r3
        end
        
        printf "\nDebugging Recommendations:\n"
        printf "  1. Review recent memory write operations in call stack\n"
        printf "  2. Check for buffer overflow in recent functions\n"
        printf "  3. Verify write buffer operations\n"
        printf "  4. Check external memory access timing\n"
        printf "  5. Review cache-related operations (if applicable)\n"
        printf "  6. Enable DWT (Data Watchpoint and Trace) if available\n"
        printf "  7. Use hardware trace to identify exact fault location\n"
        printf "\n"
        printf "Note: Imprecise faults are harder to debug.\n"
        printf "      Consider enabling precise fault reporting if possible.\n"
    else
        printf "No imprecise bus fault detected\n"
        printf "BFSR.IMPRECISERR = 0\n"
    end
end
document analyze_imprecise_fault
Detailed analysis of imprecise bus fault.
[Requires stopped target] - Analyzes imprecise bus fault characteristics.
Imprecise faults occur when the fault address cannot be precisely determined,
often due to write buffer operations or delayed memory accesses.
This function analyzes stacked registers and call stack to identify possible fault causes.
end

# ============================================================================
# Phase 4.1.5: Exception Priority Escalation and Nesting Analysis
# ============================================================================

# Exception Priority Escalation 분석
define analyze_exception_escalation
    set $icsr = *(uint32_t*)0xE000ED04
    set $vectactive = $icsr & 0x1FF
    set $vectpending = ($icsr >> 12) & 0x1FF
    
    printf "\n=== Exception Escalation Analysis ===\n"
    printf "ICSR (0xE000ED04) = 0x%08x\n", $icsr
    printf "  VECTACTIVE = %d (Active exception number)\n", $vectactive
    printf "  VECTPENDING = %d (Pending exception number)\n", $vectpending
    printf "\n"
    
    # Priority 확인
    if $vectactive >= 3 && $vectactive <= 6
        printf "Fault Exception Active:\n"
        if $vectactive == 3
            printf "  HardFault (always highest priority)\n"
        else
            if $vectactive == 4
                printf "  MemManage Fault\n"
            else
                if $vectactive == 5
                    printf "  BusFault\n"
                else
                    if $vectactive == 6
                        printf "  UsageFault\n"
                    end
                end
            end
        end
        
        # Escalation 원인 분석
        if $vectactive == 3
            set $hfsr = *(uint32_t*)0xE000ED2C
            printf "\nHFSR (0xE000ED2C) = 0x%08x\n", $hfsr
            set $forced = (($hfsr >> 30) & 1)
            set $vecttbl = (($hfsr >> 1) & 1)
            set $debug_evt = (($hfsr >> 31) & 1)
            
            if $forced == 1
                printf "\nEscalation Cause: FORCED (lower priority fault escalated)\n"
                printf "  FORCED = 1: A lower priority fault was escalated to HardFault\n"
                printf "  Original fault information is in CFSR\n"
                
                # CFSR에서 원래 fault 확인
                set $cfsr = *(uint32_t*)0xE000ED28
                printf "\nCFSR (0xE000ED28) = 0x%08x\n", $cfsr
                
                set $mmfsr = ($cfsr >> 0) & 0xFF
                set $bfsr = ($cfsr >> 8) & 0xFF
                set $ufsr = ($cfsr >> 16) & 0xFFFF
                
                if $mmfsr != 0
                    printf "  Original fault: MemManage Fault (MMFSR = 0x%02x)\n", $mmfsr
                end
                if $bfsr != 0
                    printf "  Original fault: BusFault (BFSR = 0x%02x)\n", $bfsr
                end
                if $ufsr != 0
                    printf "  Original fault: UsageFault (UFSR = 0x%04x)\n", $ufsr
                end
                
                printf "\nEscalation Reasons:\n"
                printf "  - Lower priority fault handler was not enabled\n"
                printf "  - Fault occurred in NMI or HardFault handler\n"
                printf "  - Fault occurred when FAULTMASK was set\n"
                printf "  - Fault occurred when BASEPRI masked the fault priority\n"
            end
            
            if $vecttbl == 1
                printf "\nVector Table Error:\n"
                printf "  VECTTBL = 1: Vector table read error during exception entry\n"
                printf "  This indicates corruption of vector table or invalid address\n"
            end
            
            if $debug_evt == 1
                printf "\nDebug Event:\n"
                printf "  DEBUGEVT = 1: Debug event caused HardFault\n"
            end
        else
            # MemManage, BusFault, UsageFault인 경우
            printf "\nNote: This fault may escalate to HardFault if:\n"
            printf "  - Fault handler is not enabled\n"
            printf "  - Fault occurs in NMI/HardFault handler\n"
            printf "  - FAULTMASK is set\n"
            printf "  - BASEPRI masks the fault priority\n"
        end
        
        # Pending exception 확인
        if $vectpending != 0
            printf "\nPending Exception:\n"
            printf "  VECTPENDING = %d\n", $vectpending
            if $vectpending >= 3 && $vectpending <= 6
                printf "  Pending fault exception detected\n"
                printf "  This may indicate multiple faults or nested exceptions\n"
            end
        end
    else
        printf "No fault exception active (VECTACTIVE = %d)\n", $vectactive
    end
end
document analyze_exception_escalation
Analyze exception priority escalation.
[Requires stopped target] - Reads ICSR and HFSR to analyze exception escalation.
Useful for understanding why a lower priority fault escalated to HardFault.
end

# Interrupt Priority와 Fault 관계 분석
define analyze_interrupt_priority_fault
    printf "\n=== Interrupt Priority and Fault Analysis ===\n"
    
    # 현재 활성화된 interrupt priority 확인
    set $basepri = $basepri
    set $primask = $primask
    set $faultmask = $faultmask
    
    printf "Interrupt Priority State:\n"
    printf "  BASEPRI = 0x%02x", $basepri
    if $basepri == 0
        printf " (No base priority masking)\n"
    else
        printf " (Masking interrupts with priority >= 0x%02x)\n", $basepri
    end
    
    printf "  PRIMASK = 0x%02x", $primask
    if $primask == 0
        printf " (Interrupts enabled)\n"
    else
        printf " (All interrupts disabled)\n"
    end
    
    printf "  FAULTMASK = 0x%02x", $faultmask
    if $faultmask == 0
        printf " (Faults enabled)\n"
    else
        printf " (All faults disabled, only NMI/HardFault active)\n"
    end
    
    # NVIC Priority 확인 (주요 interrupt들)
    printf "\nNVIC Priorities (selected interrupts):\n"
    printf "Note: NVIC_IPR register addresses are MCU-specific\n"
    printf "      Check MCU datasheet for exact addresses\n"
    printf "\n"
    printf "Common NVIC_IPR base address: 0xE000E400\n"
    printf "  Each interrupt has 4 priority bits (bits [7:4] of IPR register)\n"
    printf "  Lower priority number = higher priority interrupt\n"
    printf "\n"
    printf "To check specific interrupt priority:\n"
    printf "  (gdb) print/x (*(uint32_t*)(0xE000E400 + (interrupt_number * 4)) >> 4) & 0xF\n"
    printf "\n"
    printf "Important interrupts for fault analysis:\n"
    printf "  - SysTick (exception #15): Check IPR[15]\n"
    printf "  - PendSV (exception #14): Check IPR[14]\n"
    printf "  - SVCall (exception #11): Check IPR[11]\n"
    
    # Fault와 interrupt priority의 관계
    printf "\nFault and Interrupt Priority Relationship:\n"
    printf "  - If FAULTMASK=1: Only NMI and HardFault can execute\n"
    printf "    Lower priority faults will escalate to HardFault\n"
    printf "  - If BASEPRI is set: Interrupts with priority >= BASEPRI are masked\n"
    printf "    Faults with masked priority may escalate\n"
    printf "  - If PRIMASK=1: All interrupts are disabled\n"
    printf "    Faults may still occur but handlers may not execute\n"
    
    # 현재 fault 상태와의 관계
    set $ipsr = $xpsr & 0x1FF
    if $ipsr >= 3 && $ipsr <= 6
        printf "\nCurrent Fault Context:\n"
        printf "  Active fault: ISR #%d\n", $ipsr
        
        if $faultmask == 1
            printf "  FAULTMASK=1: This fault should not execute (escalation occurred)\n"
        else
            if $basepri != 0
                printf "  BASEPRI=0x%02x: Check if fault priority is masked\n", $basepri
            end
        end
    end
end
document analyze_interrupt_priority_fault
Analyze relationship between interrupt priority and fault occurrence.
[Requires stopped target] - Reads interrupt priority registers and analyzes their relationship with faults.
Useful for understanding why faults escalate or why fault handlers don't execute.
end

# Exception Nesting Depth 분석
define analyze_exception_nesting
    printf "\n=== Exception Nesting Analysis ===\n"
    
    # 스택에서 EXC_RETURN 패턴 찾기
    # EXC_RETURN은 0xFFFFFFFx 형태
    set $sp_current = (unsigned int)$sp
    set $nesting_depth = 0
    set $max_depth = 10
    set $depth = 0
    set $found_exc_returns = 0
    
    printf "Analyzing exception nesting from current stack...\n"
    printf "Current SP = 0x%08x\n", $sp_current
    printf "\n"
    
    # 현재 스택 프레임에서 EXC_RETURN 확인
    set $current_lr = $lr
    if ($current_lr & 0xFFFFFFF0) == 0xFFFFFFF0
        set $found_exc_returns = $found_exc_returns + 1
        set $nesting_depth = $nesting_depth + 1
        printf "Nesting Level %d: EXC_RETURN = 0x%08x (current LR)\n", \
            $nesting_depth, $current_lr
        
        # EXC_RETURN 분석
        if ($current_lr & 0x4) == 0
            printf "  Return to: Thread mode\n"
        else
            printf "  Return to: Handler mode\n"
        end
        
        if ($current_lr & 0x8) == 0
            printf "  Stack: MSP\n"
        else
            printf "  Stack: PSP\n"
        end
        
        if ($current_lr & 0x2) == 0
            printf "  Security: Secure state\n"
        else
            printf "  Security: Non-secure state\n"
        end
    end
    
    # 스택 프레임을 따라가며 EXC_RETURN 찾기
    # 각 exception stack frame은 32바이트 (8 words)
    # SP+0x14에 EXC_RETURN이 저장됨
    set $nesting_loop_exit = 0
    while $depth < $max_depth && $nesting_loop_exit == 0
        set $lr_value = *(uint32_t*)((char *)$sp_current + 0x14)
        if ($lr_value & 0xFFFFFFF0) == 0xFFFFFFF0
            # 이미 현재 LR에서 확인했으므로 중복 제외
            if $lr_value != $current_lr
                set $found_exc_returns = $found_exc_returns + 1
                set $nesting_depth = $nesting_depth + 1
                printf "\nNesting Level %d: EXC_RETURN = 0x%08x\n", \
                    $nesting_depth, $lr_value
                printf "  Stack frame at SP = 0x%08x\n", $sp_current
                
                # Stacked PC 확인
                set $stacked_pc = *(uint32_t*)((char *)$sp_current + 0x18)
                printf "  Stacked PC = 0x%08x\n", $stacked_pc
                
                # EXC_RETURN 분석
                if ($lr_value & 0x4) == 0
                    printf "  Return to: Thread mode\n"
                else
                    printf "  Return to: Handler mode\n"
                end
                
                if ($lr_value & 0x8) == 0
                    printf "  Stack: MSP\n"
                else
                    printf "  Stack: PSP\n"
                end
            end
        end
        
        # 다음 스택 프레임으로 이동 (예상)
        # 주의: 스택이 손상되었을 수 있으므로 주의 깊게 처리
        set $sp_current = (char *)$sp_current + 32
        set $depth = $depth + 1
        
        # SP 유효성 검증
        if $sp_current < $CONFIG_SRAM_START || $sp_current >= $CONFIG_SRAM_END
            printf "\nWarning: SP out of range, stopping analysis\n"
            set $nesting_loop_exit = 1
        end
    end
    
    printf "\nException Nesting Summary:\n"
    printf "  Total nesting depth: %d\n", $nesting_depth
    printf "  EXC_RETURN patterns found: %d\n", $found_exc_returns
    
    if $nesting_depth > 3
        printf "\nWarning: Deep exception nesting detected\n"
        printf "  This may indicate:\n"
        printf "  - Multiple nested interrupts\n"
        printf "  - Fault within fault handler\n"
        printf "  - Complex exception handling scenario\n"
    end
    
    if $nesting_depth == 0
        printf "\nNo exception nesting detected\n"
        printf "  Current context may be in Thread mode or first exception\n"
    end
end
document analyze_exception_nesting
Analyze exception nesting depth from stack frames.
[Requires stopped target] - Analyzes stack to find EXC_RETURN patterns indicating nested exceptions.
Useful for understanding complex exception scenarios and nested fault situations.
end

# ============================================================================
# Phase 4.1.6: Automatic Fault Logging
# ============================================================================

# 자동 로깅 기능 활성화
define enable_fault_logging
    printf "\n=== Fault Logging Setup ===\n"
    printf "Enabling fault logging...\n"
    printf "Log file: fault_log.txt\n"
    printf "\n"
    
    # GDB logging 활성화
    set logging on fault_log.txt
    set logging overwrite on
    
    printf "Fault logging enabled\n"
    printf "All subsequent fault analysis output will be logged to fault_log.txt\n"
    printf "\n"
    printf "To disable logging:\n"
    printf "  (gdb) set logging off\n"
    printf "Or use: disable_fault_logging\n"
end
document enable_fault_logging
Enable automatic fault logging to file.
[Can be used while running] - Sets up GDB logging to save fault analysis output.
All fault analysis commands will log their output to fault_log.txt.
end

# 자동 로깅 기능 비활성화
define disable_fault_logging
    printf "\n=== Fault Logging Disable ===\n"
    set logging off
    printf "Fault logging disabled\n"
end
document disable_fault_logging
Disable automatic fault logging.
[Can be used while running] - Turns off GDB logging.
end

# Fault 정보를 로그에 저장
define log_fault_info
    printf "\n=== Fault Log Entry ===\n"
    printf "Timestamp: [Manual entry - check system time]\n"
    printf "\n"
    
    # Fault 정보 출력 (로그에 자동 저장됨)
    printf "--- Fault Analysis ---\n"
    analyze_fault_smart
    
    printf "\n--- Fault Context Recovery ---\n"
    recover_fault_context
    
    printf "\n--- Fault Location ---\n"
    show_fault_location
    
    printf "\n--- Exception Escalation ---\n"
    analyze_exception_escalation
    
    printf "\n--- Interrupt Priority ---\n"
    analyze_interrupt_priority_fault
    
    printf "\n--- Exception Nesting ---\n"
    analyze_exception_nesting
    
    # MMFAR/BFAR가 유효한 경우 주소 분석
    set $cfsr = *(uint32_t*)0xE000ED28
    set $mmfsr = ($cfsr >> 0) & 0xFF
    set $bfsr = ($cfsr >> 8) & 0xFF
    
    if (($mmfsr >> 7) & 1) == 1
        set $mmfar = *(uint32_t*)0xE000ED34
        printf "\n--- MMFAR Analysis ---\n"
        dump_fault_address $mmfar
        analyze_fault_address $mmfar
    end
    
    if (($bfsr >> 7) & 1) == 1
        set $bfar = *(uint32_t*)0xE000ED38
        printf "\n--- BFAR Analysis ---\n"
        dump_fault_address $bfar
        analyze_fault_address $bfar
    end
    
    # MPU 설정 확인 (MemManage Fault인 경우)
    set $ipsr = $xpsr & 0x1FF
    if $ipsr == 4
        printf "\n--- MPU Configuration ---\n"
        analyze_mpu_config
    end
    
    printf "\n=== Fault Log Entry Complete ===\n"
    printf "All information has been logged to fault_log.txt\n"
end
document log_fault_info
Log comprehensive fault information to file.
[Requires stopped target] - Performs comprehensive fault analysis and logs all results.
Use 'enable_fault_logging' first to set up logging, then call this function when fault occurs.
end

# ============================================================================
# Phase 4.1.7: DWT (Data Watchpoint and Trace) Support
# ============================================================================

# DWT (Data Watchpoint and Trace) 설정 확인 및 분석
define analyze_dwt_config
    printf "\n=== DWT (Data Watchpoint and Trace) Configuration ===\n"
    
    # DWT Control Register (0xE0001000)
    set $dwt_ctrl = *(uint32_t*)0xE0001000
    printf "DWT_CTRL (0xE0001000) = 0x%08x\n", $dwt_ctrl
    
    # DWT Control Register 비트 분석
    set $cycntena = ($dwt_ctrl >> 0) & 1
    set $foldcnt = ($dwt_ctrl >> 10) & 0x1F
    set $lsucntena = ($dwt_ctrl >> 1) & 1
    set $sleepcntena = ($dwt_ctrl >> 2) & 1
    set $exccntena = ($dwt_ctrl >> 3) & 1
    set $cpidena = ($dwt_ctrl >> 4) & 1
    set $exctrcena = ($dwt_ctrl >> 5) & 1
    set $pcsamplena = ($dwt_ctrl >> 6) & 1
    set $syncprsnt = (($dwt_ctrl >> 28) & 0xF)
    set $numcomp = (($dwt_ctrl >> 28) & 0xF)
    
    printf "\nDWT Control Register Bits:\n"
    printf "  CYCCNTENA = %d (Cycle counter enable)\n", $cycntena
    printf "  FOLDCNT = %d (Folded instruction count)\n", $foldcnt
    printf "  LSUCNTENA = %d (LSU counter enable)\n", $lsucntena
    printf "  SLEEPCNTENA = %d (Sleep counter enable)\n", $sleepcntena
    printf "  EXCCNTENA = %d (Exception overhead counter enable)\n", $exccntena
    printf "  CPIDENA = %d (CPI counter enable)\n", $cpidena
    printf "  EXCTRCENA = %d (Exception trace enable)\n", $exctrcena
    printf "  PCSAMPLENA = %d (PC sampling enable)\n", $pcsamplena
    printf "  SYNCTAP = %d (Synchronization tap)\n", $syncprsnt
    printf "  NUMCOMP = %d (Number of comparators)\n", $numcomp
    
    # DWT Cycle Counter (0xE0001004)
    set $dwt_cyccnt = *(uint32_t*)0xE0001004
    printf "\nDWT_CYCCNT (0xE0001004) = 0x%08x (%u cycles)\n", $dwt_cyccnt, $dwt_cyccnt
    
    # DWT Comparator 확인 (최대 4개, MCU별로 다를 수 있음)
    printf "\nDWT Comparators (for watchpoints):\n"
    printf "Note: Number of comparators is MCU-specific\n"
    printf "      Check MCU datasheet for exact number\n"
    printf "\n"
    printf "Common DWT Comparator registers:\n"
    printf "  DWT_COMP0 (0xE0001020): Comparator 0\n"
    printf "  DWT_COMP1 (0xE0001030): Comparator 1\n"
    printf "  DWT_COMP2 (0xE0001040): Comparator 2\n"
    printf "  DWT_COMP3 (0xE0001050): Comparator 3\n"
    printf "\n"
    printf "Each comparator has:\n"
    printf "  COMP: Comparator value (0xE0001020, 0xE0001030, ...)\n"
    printf "  MASK: Mask value (0xE0001024, 0xE0001034, ...)\n"
    printf "  FUNCTION: Function register (0xE0001028, 0xE0001038, ...)\n"
    
    # DWT 사용 가능 여부 확인
    if $numcomp > 0
        printf "\nDWT Status: Available\n"
        printf "  Number of comparators: %d\n", $numcomp
        printf "  DWT can be used for hardware watchpoints\n"
        printf "  Note: GDB watchpoints may use DWT automatically\n"
    else
        printf "\nDWT Status: Not available or not configured\n"
        printf "  Check if DWT is enabled in MCU configuration\n"
    end
    
    printf "\nDWT Usage Notes:\n"
    printf "  - DWT comparators are used by GDB watchpoints\n"
    printf "  - Hardware watchpoints are limited (typically 2-4)\n"
    printf "  - Software watchpoints are slower but unlimited\n"
    printf "  - Use 'info watchpoints' to see current watchpoints\n"
end
document analyze_dwt_config
Analyze DWT (Data Watchpoint and Trace) configuration.
[Requires stopped target] - Reads DWT registers to check configuration and availability.
Useful for understanding hardware watchpoint capabilities and DWT status.
end

# DWT Comparator 설정 확인 (특정 comparator)
define show_dwt_comparator
    if $argc == 1
        set $comp_num = $arg0
        if $comp_num >= 0 && $comp_num < 4
            set $comp_base = (char *)0xE0001020 + ($comp_num * 0x10)
            set $comp_reg = *(uint32_t*)$comp_base
            set $mask_reg = *(uint32_t*)((char *)$comp_base + 0x4)
            set $func_reg = *(uint32_t*)((char *)$comp_base + 0x8)
            
            printf "\n=== DWT Comparator %d ===\n", $comp_num
            printf "Base Address: 0x%08x\n", $comp_base
            printf "COMP (0x%08x) = 0x%08x\n", $comp_base, $comp_reg
            printf "MASK (0x%08x) = 0x%08x\n", (char *)$comp_base + 0x4, $mask_reg
            printf "FUNCTION (0x%08x) = 0x%08x\n", (char *)$comp_base + 0x8, $func_reg
            
            # FUNCTION 레지스터 분석
            set $func_enable = ($func_reg >> 0) & 1
            set $func_function = (($func_reg >> 0) & 0xF)
            set $func_datasize = (($func_reg >> 2) & 0x3)
            set $func_match = (($func_reg >> 4) & 0x3)
            set $func_action = (($func_reg >> 6) & 0x3)
            
            printf "\nFUNCTION Register Analysis:\n"
            printf "  ENABLE = %d\n", $func_enable
            printf "  FUNCTION = 0x%x\n", $func_function
            printf "  DATASIZE = %d (0=byte, 1=halfword, 2=word)\n", $func_datasize
            printf "  MATCH = %d (0=equal, 1=mismatch)\n", $func_match
            printf "  ACTION = %d (0=disable, 1=trace, 2=PC sample, 3=breakpoint)\n", $func_action
            
            if $func_enable == 1
                printf "\nComparator %d: Enabled\n", $comp_num
                printf "  Watch address: 0x%08x\n", $comp_reg
                if $func_action == 3
                    printf "  Action: Breakpoint (watchpoint active)\n"
                else
                    printf "  Action: Trace/PC sample\n"
                end
            else
                printf "\nComparator %d: Disabled\n", $comp_num
            end
        else
            printf "Error: Comparator number must be 0-3\n"
            printf "Usage: show_dwt_comparator <0-3>\n"
        end
    else
        printf "Usage: show_dwt_comparator <comparator_number>\n"
        printf "  comparator_number: 0-3\n"
        printf "\nExample:\n"
        printf "  show_dwt_comparator 0\n"
        printf "  show_dwt_comparator 1\n"
    end
end
document show_dwt_comparator
Show DWT comparator configuration.
[Requires stopped target] - Reads DWT comparator registers for specified comparator.
Useful for checking which watchpoints are using hardware comparators.
end

# ============================================================================
# Phase 4.1.8: Automatic Breakpoint on Fault
# ============================================================================

# Fault 핸들러에 자동 Breakpoint 설정 및 분석
define auto_breakpoint_on_fault
    printf "\n=== Automatic Breakpoint on Fault Setup ===\n"
    printf "Setting breakpoints on fault handlers...\n"
    printf "\n"
    
    # Fault 핸들러 심볼 확인 및 breakpoint 설정
    set $hardfault_set = 0
    set $memmanage_set = 0
    set $busfault_set = 0
    set $usagefault_set = 0
    
    # HardFault_Handler
    printf "Checking HardFault_Handler...\n"
    set $hardfault_addr = &HardFault_Handler
    if $hardfault_addr != 0
        break HardFault_Handler
        commands
            printf "\n=== Auto Fault Analysis: HardFault ===\n"
            analyze_fault_smart
            recover_fault_context
            show_fault_location
            printf "\n=== Auto Analysis Complete ===\n"
            printf "Type 'continue' to resume execution\n"
        end
        set $hardfault_set = 1
        printf "  [OK] HardFault_Handler breakpoint set\n"
    else
        printf "  [WARNING] HardFault_Handler symbol not found\n"
    end
    
    # MemManage_Handler
    printf "Checking MemManage_Handler...\n"
    set $memmanage_addr = &MemManage_Handler
    if $memmanage_addr != 0
        break MemManage_Handler
        commands
            printf "\n=== Auto Fault Analysis: MemManage Fault ===\n"
            analyze_fault_smart
            recover_fault_context
            show_fault_location
            analyze_mpu_config
            printf "\n=== Auto Analysis Complete ===\n"
            printf "Type 'continue' to resume execution\n"
        end
        set $memmanage_set = 1
        printf "  [OK] MemManage_Handler breakpoint set\n"
    else
        printf "  [WARNING] MemManage_Handler symbol not found\n"
    end
    
    # BusFault_Handler
    printf "Checking BusFault_Handler...\n"
    set $busfault_addr = &BusFault_Handler
    if $busfault_addr != 0
        break BusFault_Handler
        commands
            printf "\n=== Auto Fault Analysis: BusFault ===\n"
            analyze_fault_smart
            recover_fault_context
            show_fault_location
            analyze_imprecise_fault
            printf "\n=== Auto Analysis Complete ===\n"
            printf "Type 'continue' to resume execution\n"
        end
        set $busfault_set = 1
        printf "  [OK] BusFault_Handler breakpoint set\n"
    else
        printf "  [WARNING] BusFault_Handler symbol not found\n"
    end
    
    # UsageFault_Handler
    printf "Checking UsageFault_Handler...\n"
    set $usagefault_addr = &UsageFault_Handler
    if $usagefault_addr != 0
        break UsageFault_Handler
        commands
            printf "\n=== Auto Fault Analysis: UsageFault ===\n"
            analyze_fault_smart
            recover_fault_context
            show_fault_location
            printf "\n=== Auto Analysis Complete ===\n"
            printf "Type 'continue' to resume execution\n"
        end
        set $usagefault_set = 1
        printf "  [OK] UsageFault_Handler breakpoint set\n"
    else
        printf "  [WARNING] UsageFault_Handler symbol not found\n"
    end
    
    printf "\n=== Setup Summary ===\n"
    printf "HardFault breakpoint: %s\n", $hardfault_set == 1 ? "Set" : "Not set"
    printf "MemManage breakpoint: %s\n", $memmanage_set == 1 ? "Set" : "Not set"
    printf "BusFault breakpoint: %s\n", $busfault_set == 1 ? "Set" : "Not set"
    printf "UsageFault breakpoint: %s\n", $usagefault_set == 1 ? "Set" : "Not set"
    
    if $hardfault_set == 1 || $memmanage_set == 1 || $busfault_set == 1 || $usagefault_set == 1
        printf "\nAutomatic fault analysis is now enabled.\n"
        printf "When a fault occurs, analysis will run automatically.\n"
        printf "\nTo disable, use: disable_auto_breakpoint_on_fault\n"
    else
        printf "\nWarning: No fault handlers found.\n"
        printf "Make sure your project has fault handler symbols defined.\n"
    end
end
document auto_breakpoint_on_fault
Set automatic breakpoints on fault handlers with auto-analysis.
[Can be used while running] - Sets breakpoints on all fault handlers.
When a fault occurs, automatic analysis will run.
Useful for debugging intermittent faults.
end

# 자동 Breakpoint 비활성화
define disable_auto_breakpoint_on_fault
    printf "\n=== Disable Automatic Breakpoint on Fault ===\n"
    printf "Removing breakpoints from fault handlers...\n"
    printf "\n"
    
    # HardFault_Handler breakpoint 제거
    set $hardfault_addr = &HardFault_Handler
    if $hardfault_addr != 0
        clear HardFault_Handler
        printf "  [OK] HardFault_Handler breakpoint removed\n"
    end
    
    # MemManage_Handler breakpoint 제거
    set $memmanage_addr = &MemManage_Handler
    if $memmanage_addr != 0
        clear MemManage_Handler
        printf "  [OK] MemManage_Handler breakpoint removed\n"
    end
    
    # BusFault_Handler breakpoint 제거
    set $busfault_addr = &BusFault_Handler
    if $busfault_addr != 0
        clear BusFault_Handler
        printf "  [OK] BusFault_Handler breakpoint removed\n"
    end
    
    # UsageFault_Handler breakpoint 제거
    set $usagefault_addr = &UsageFault_Handler
    if $usagefault_addr != 0
        clear UsageFault_Handler
        printf "  [OK] UsageFault_Handler breakpoint removed\n"
    end
    
    printf "\nAutomatic fault breakpoints disabled.\n"
end
document disable_auto_breakpoint_on_fault
Disable automatic breakpoints on fault handlers.
[Can be used while running] - Removes breakpoints from all fault handlers.
end

# ============================================================================
# Phase 4.2: Automated Debugging Workflow
# ============================================================================

# Automated debugging workflow
define auto_debug
    printf "\n=== Automated Debugging Workflow ===\n"
    printf "Performing comprehensive system analysis and problem detection...\n"
    printf "\n"
    
    # Step 1: System state collection
    printf "--- Step 1: System State Collection ---\n"
    
    # Phase detection
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "System Phase: Pre-RTOS (FreeRTOS not started)\n"
        set $detected_phase = 0
    else
        printf "System Phase: Post-RTOS (FreeRTOS running)\n"
        printf "Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        set $detected_phase = 1
    end
    
    # Context detection
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    if $isr_number == 0
        printf "Execution Mode: Thread Mode\n"
        set $is_handler_mode = 0
    else
        printf "Execution Mode: Handler Mode (Exception/Interrupt)\n"
        printf "ISR Number: %d\n", $isr_number
        set $is_handler_mode = 1
    end
    
    # Register state
    printf "PC = 0x%08x\n", $pc
    printf "LR = 0x%08x\n", $lr
    printf "SP = 0x%08x\n", $sp
    
    # Step 2: Common problem pattern checks
    printf "\n--- Step 2: Common Problem Pattern Checks ---\n"
    
    set $problem_count = 0
    set $warning_count = 0
    
    # Check 1: Active fault detection
    if $isr_number >= 3 && $isr_number <= 6
        printf "\n[PROBLEM DETECTED] Active Fault: ISR #%d\n", $isr_number
        set $problem_count = $problem_count + 1
        
        if $isr_number == 3
            printf "  Fault Type: HardFault\n"
        else
            if $isr_number == 4
                printf "  Fault Type: MemManage Fault\n"
            else
                if $isr_number == 5
                    printf "  Fault Type: BusFault\n"
                else
                    if $isr_number == 6
                        printf "  Fault Type: UsageFault\n"
                    end
                end
            end
        end
    else
        printf "[OK] No active fault detected\n"
    end
    
    # Check 2: Stack pointer validation
    printf "\n[Check 2] Stack Pointer Validation:\n"
    if $sp >= $CONFIG_SRAM_START && $sp < $CONFIG_SRAM_END
        printf "  [OK] SP is in SRAM range\n"
    else
        printf "  [PROBLEM] SP is outside typical SRAM range\n"
        set $problem_count = $problem_count + 1
    end
    
    # Check 3: PC validation
    printf "\n[Check 3] Program Counter Validation:\n"
    if $pc >= $CONFIG_FLASH_START && $pc < $CONFIG_FLASH_END
        printf "  [OK] PC is in Flash range\n"
    else
        printf "  [PROBLEM] PC is outside Flash range\n"
        set $problem_count = $problem_count + 1
    end
    
    # Check 4: LR validation
    printf "\n[Check 4] Link Register Validation:\n"
    if $lr >= $CONFIG_FLASH_START && $lr < $CONFIG_FLASH_END
        printf "  [OK] LR is in Flash range\n"
    else
        if ($lr & 0xFFFFFFF0) == 0xFFFFFFF0
            printf "  [OK] LR appears to be EXC_RETURN value\n"
        else
            printf "  [WARNING]  LR is outside Flash range and not EXC_RETURN\n"
            set $warning_count = $warning_count + 1
        end
    end
    
    # Check 5: Phase-specific checks
    printf "\n[Check 5] Phase-Specific Checks:\n"
    if $detected_phase == 1
        # Post-RTOS checks
        printf "  Post-RTOS environment detected\n"
        printf "  [INFO]  Use 'analyze_tasks' to check all tasks\n"
        printf "  [INFO]  Use 'check_task_stacks' to verify task stacks\n"
        printf "  [INFO]  Use 'analyze_sync_objects' to check synchronization\n"
    else
        # Pre-RTOS checks
        printf "  Pre-RTOS environment detected\n"
        printf "  [INFO]  Use 'verify_init_sequence' to check initialization\n"
        printf "  [INFO]  Use 'check_hardware_config' to verify hardware setup\n"
    end
    
    # Step 3: Detailed analysis (if fault detected)
    printf "\n--- Step 3: Detailed Analysis (if applicable) ---\n"
    
    if $isr_number >= 3 && $isr_number <= 6
        printf "Active fault detected - performing detailed analysis...\n"
        printf "\n"
        printf "[INFO]  Running 'diagnose_fault_cause' for detailed fault analysis...\n"
        printf "[INFO]  (Run 'diagnose_fault_cause' manually for full output)\n"
        printf "\n"
        printf "[INFO]  Running 'suggest_fault_solution' for solution recommendations...\n"
        printf "[INFO]  (Run 'suggest_fault_solution' manually for full output)\n"
    else
        printf "No active fault - skipping detailed fault analysis\n"
    end
    
    # Step 4: Summary and recommendations
    printf "\n--- Step 4: Summary and Recommendations ---\n"
    
    printf "\nProblem Summary:\n"
    printf "  Problems Detected: %d\n", $problem_count
    printf "  Warnings: %d\n", $warning_count
    
    if $problem_count > 0
        printf "\n[ACTION REQUIRED] Problems detected in system state.\n"
        printf "Recommended actions:\n"
        
        if $isr_number >= 3 && $isr_number <= 6
            printf "  1. Run 'diagnose_fault_cause' for detailed fault analysis\n"
            printf "  2. Run 'suggest_fault_solution' for solution recommendations\n"
            if $isr_number == 4 || $isr_number == 5
                set $cfsr = *(uint32_t*)0xE000ED28
                if $isr_number == 4
                    if (($cfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "  3. Run 'analyze_fault_address 0x%08x' to analyze fault address\n", $mmfar
                    end
                else
                    if (($cfsr >> 15) & 1) == 1
                        set $bfar = *(uint32_t*)0xE000ED38
                        printf "  3. Run 'analyze_fault_address 0x%08x' to analyze fault address\n", $bfar
                    end
                end
            end
            printf "  4. Run 'recover_fault_context' to attempt context recovery\n"
        end
        
        if $sp < $CONFIG_SRAM_START || $sp >= $CONFIG_SRAM_END
            printf "  5. Investigate stack pointer corruption\n"
            printf "     - Use 'analyze_stack_smart' for detailed stack analysis\n"
        end
        
        if $pc < $CONFIG_FLASH_START || $pc >= $CONFIG_FLASH_END
            printf "  6. Investigate program counter corruption\n"
            printf "     - Check code section integrity\n"
            printf "     - Review call stack (backtrace)\n"
        end
        
    else
        printf "\n[OK] No critical problems detected in basic checks.\n"
        printf "System appears to be in a stable state.\n"
        printf "\nFor comprehensive analysis, use:\n"
        printf "  - analyze_system: Integrated system analysis\n"
        if $detected_phase == 1
            printf "  - analyze_tasks: Task analysis\n"
            printf "  - analyze_scheduler: Scheduler analysis\n"
        end
    end
    
    # Step 5: Generate report option
    printf "\n--- Step 5: Report Generation ---\n"
    printf "To generate a detailed debug report, run:\n"
    printf "  generate_debug_report\n"
    printf "\nThis will create a comprehensive report with:\n"
    printf "  - Timestamp\n"
    printf "  - System state snapshot\n"
    printf "  - Detected problems\n"
    printf "  - Recommended solutions\n"
    
    # Final summary
    printf "\n=== Automated Debugging Workflow Summary ===\n"
    printf "System Phase: "
    if $detected_phase == 0
        printf "Pre-RTOS\n"
    else
        printf "Post-RTOS\n"
    end
    printf "Execution Mode: "
    if $is_handler_mode == 0
        printf "Thread Mode\n"
    else
        printf "Handler Mode (ISR #%d)\n", $isr_number
    end
    printf "Problems Detected: %d\n", $problem_count
    printf "Warnings: %d\n", $warning_count
    
    if $problem_count > 0
        printf "\n[STATUS] Problems detected - manual investigation required\n"
    else
        printf "\n[STATUS] No critical problems detected\n"
    end
end
document auto_debug
Automated debugging workflow.
This function performs comprehensive automated analysis:
  1. System state collection (phase, context, registers)
  2. Common problem pattern checks
  3. Detailed analysis (if fault detected)
  4. Summary and recommendations
  5. Report generation guidance

The function automatically:
  - Detects system phase (Pre-RTOS vs Post-RTOS)
  - Detects execution context (Thread vs Handler mode)
  - Validates critical registers (SP, PC, LR)
  - Identifies active faults
  - Provides prioritized action recommendations

[Requires stopped target] - Reads registers and performs analysis.
Note: This is a high-level automated workflow. For detailed analysis,
      use specific analysis functions (diagnose_fault_cause, etc.).
end

# Generate comprehensive debug report
define generate_debug_report
    printf "\n=== Generating Debug Report ===\n"
    printf "Collecting system state and generating comprehensive report...\n"
    printf "\n"
    
    # Report header
    printf "========================================\n"
    printf "  DEBUG REPORT\n"
    printf "========================================\n"
    printf "\n"
    
    # Timestamp (GDB doesn't have direct time access, so we note the session)
    printf "--- Report Information ---\n"
    printf "Report Type: Comprehensive System Debug Report\n"
    printf "Generated: During GDB session\n"
    printf "Target: ARM Cortex-M4\n"
    printf "\n"
    
    # Section 1: System Phase and Context
    printf "========================================\n"
    printf "  SECTION 1: System Phase\n"
    printf "========================================\n"
    
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "System Phase: Pre-RTOS (FreeRTOS not started)\n"
        set $detected_phase = 0
    else
        printf "System Phase: Post-RTOS (FreeRTOS running)\n"
        printf "Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        set $detected_phase = 1
    end
    
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    printf "Execution Mode: "
    if $isr_number == 0
        printf "Thread Mode\n"
        set $is_handler_mode = 0
    else
        printf "Handler Mode (Exception/Interrupt)\n"
        printf "ISR Number: %d\n", $isr_number
        set $is_handler_mode = 1
    end
    
    # Section 2: Register State
    printf "\n========================================\n"
    printf "  SECTION 2: Register State\n"
    printf "========================================\n"
    
    printf "PC = 0x%08x\n", $pc
    printf "LR = 0x%08x\n", $lr
    printf "SP = 0x%08x\n", $sp
    
    set $spsel = ($control >> 1) & 1
    printf "CONTROL = 0x%08x\n", $control
    printf "  SPSEL = %d\n", $spsel
    
    printf "PRIMASK = 0x%08x\n", $primask
    printf "BASEPRI = 0x%08x\n", $basepri
    printf "FAULTMASK = 0x%08x\n", $faultmask
    
    # Section 3: Fault Status (if applicable)
    printf "\n========================================\n"
    printf "  SECTION 3: Fault Status\n"
    printf "========================================\n"
    
    if $isr_number >= 3 && $isr_number <= 6
        if $isr_number == 3
            printf "Active Fault: HardFault\n"
        else
            if $isr_number == 4
                printf "Active Fault: MemManage Fault\n"
            else
                if $isr_number == 5
                    printf "Active Fault: BusFault\n"
                else
                    if $isr_number == 6
                        printf "Active Fault: UsageFault\n"
                    end
                end
            end
        end
        
        set $cfsr = *(uint32_t*)0xE000ED28
        printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
        
        if $isr_number == 3
            set $hfsr = *(uint32_t*)0xE000ED2C
            printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
        end
        
        if $isr_number == 4
            if (($cfsr >> 7) & 1) == 1
                set $mmfar = *(uint32_t*)0xE000ED34
                printf "MMFAR (0xE000ED34) = 0x%08x\n", $mmfar
            end
        end
        
        if $isr_number == 5
            if (($cfsr >> 15) & 1) == 1
                set $bfar = *(uint32_t*)0xE000ED38
                printf "BFAR (0xE000ED38) = 0x%08x\n", $bfar
            end
        end
        
        printf "\n[INFO]  For detailed fault analysis, run:\n"
        printf "  diagnose_fault_cause\n"
        printf "  suggest_fault_solution\n"
    else
        printf "No active fault detected\n"
    end
    
    # Section 4: Memory Validation
    printf "\n========================================\n"
    printf "  SECTION 4: Memory Validation\n"
    printf "========================================\n"
    
    set $pc_valid = 0
    set $sp_valid = 0
    set $lr_valid = 0
    
    printf "PC = 0x%08x", $pc
    if $pc >= $CONFIG_FLASH_START && $pc < $CONFIG_FLASH_END
        printf " [OK] (Flash range)\n"
        set $pc_valid = 1
    else
        printf " [WARNING] (Outside Flash range)\n"
    end
    
    printf "SP = 0x%08x", $sp
    if $sp >= $CONFIG_SRAM_START && $sp < $CONFIG_SRAM_END
        printf " [OK] (SRAM range)\n"
        set $sp_valid = 1
    else
        printf " [WARNING] (Outside SRAM range)\n"
    end
    
    printf "LR = 0x%08x", $lr
    if $lr >= $CONFIG_FLASH_START && $lr < $CONFIG_FLASH_END
        printf " [OK] (Flash range)\n"
        set $lr_valid = 1
    else
        if ($lr & 0xFFFFFFF0) == 0xFFFFFFF0
            printf " [OK] (EXC_RETURN value)\n"
            set $lr_valid = 1
        else
            printf " [WARNING] (Outside Flash range, not EXC_RETURN)\n"
        end
    end
    
    # Section 5: Detected Problems
    printf "\n========================================\n"
    printf "  SECTION 5: Detected Problems\n"
    printf "========================================\n"
    
    set $problem_count = 0
    
    if $isr_number >= 3 && $isr_number <= 6
        printf "Problem #%d: Active Fault (ISR #%d)\n", $problem_count + 1, $isr_number
        set $problem_count = $problem_count + 1
    end
    
    if $sp_valid == 0
        printf "Problem #%d: Stack Pointer Invalid\n", $problem_count + 1
        printf "  SP = 0x%08x (outside typical SRAM range)\n", $sp
        set $problem_count = $problem_count + 1
    end
    
    if $pc_valid == 0
        printf "Problem #%d: Program Counter Invalid\n", $problem_count + 1
        printf "  PC = 0x%08x (outside Flash range)\n", $pc
        set $problem_count = $problem_count + 1
    end
    
    if $problem_count == 0
        printf "No critical problems detected in basic checks.\n"
    end
    
    # Section 6: Recommended Actions
    printf "\n========================================\n"
    printf "  SECTION 6: Recommended Actions\n"
    printf "========================================\n"
    
    if $problem_count > 0
        printf "Priority actions based on detected problems:\n"
        printf "\n"
        
        if $isr_number >= 3 && $isr_number <= 6
            printf "1. [HIGH PRIORITY] Fault Analysis\n"
            printf "   - Run 'diagnose_fault_cause' for detailed analysis\n"
            printf "   - Run 'suggest_fault_solution' for solutions\n"
            if $isr_number == 4 || $isr_number == 5
                set $cfsr = *(uint32_t*)0xE000ED28
                if $isr_number == 4
                    if (($cfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "   - Run 'analyze_fault_address 0x%08x'\n", $mmfar
                    end
                else
                    if (($cfsr >> 15) & 1) == 1
                        set $bfar = *(uint32_t*)0xE000ED38
                        printf "   - Run 'analyze_fault_address 0x%08x'\n", $bfar
                    end
                end
            end
            printf "   - Run 'recover_fault_context' to attempt recovery\n"
        end
        
        if $sp_valid == 0
            printf "\n2. [HIGH PRIORITY] Stack Pointer Investigation\n"
            printf "   - Run 'analyze_stack_smart' for detailed stack analysis\n"
            printf "   - Check for stack corruption\n"
            printf "   - Verify stack boundary settings\n"
        end
        
        if $pc_valid == 0
            printf "\n3. [HIGH PRIORITY] Program Counter Investigation\n"
            printf "   - Review call stack (backtrace)\n"
            printf "   - Check code section integrity\n"
            printf "   - Verify exception return sequence\n"
        end
    else
        printf "No critical problems detected.\n"
        printf "\nFor comprehensive analysis, use:\n"
        printf "  - analyze_system: Integrated system analysis\n"
        if $detected_phase == 1
            printf "  - analyze_tasks: Task analysis\n"
            printf "  - analyze_scheduler: Scheduler analysis\n"
        end
    end
    
    # Section 7: Phase-Specific Information
    printf "\n========================================\n"
    printf "  SECTION 7: Phase-Specific Information\n"
    printf "========================================\n"
    
    if $detected_phase == 0
        printf "Pre-RTOS Environment:\n"
        printf "  - FreeRTOS has not started\n"
        printf "  - System is in initialization phase\n"
        printf "\nRecommended analysis:\n"
        printf "  - verify_init_sequence: Check initialization sequence\n"
        printf "  - check_hardware_config: Verify hardware configuration\n"
        printf "  - analyze_stack_pre_rtos: Pre-RTOS stack analysis\n"
    else
        printf "Post-RTOS Environment:\n"
        printf "  - FreeRTOS is running\n"
        printf "  - Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        printf "\nRecommended analysis:\n"
        printf "  - analyze_tasks: Analyze all tasks\n"
        printf "  - check_task_stacks: Check task stacks\n"
        printf "  - analyze_sync_objects: Check synchronization objects\n"
        printf "  - analyze_scheduler: Check scheduler status\n"
    end
    
    # Section 8: Call Stack
    printf "\n========================================\n"
    printf "  SECTION 8: Call Stack\n"
    printf "========================================\n"
    printf "[INFO]  Use 'backtrace' command to see full call stack\n"
    printf "[INFO]  Use 'backtrace full' to see local variables\n"
    
    # Report footer
    printf "\n========================================\n"
    printf "  END OF DEBUG REPORT\n"
    printf "========================================\n"
    printf "\n"
    printf "Report Summary:\n"
    printf "  System Phase: "
    if $detected_phase == 0
        printf "Pre-RTOS\n"
    else
        printf "Post-RTOS\n"
    end
    printf "  Execution Mode: "
    if $is_handler_mode == 0
        printf "Thread Mode\n"
    else
        printf "Handler Mode (ISR #%d)\n", $isr_number
    end
    printf "  Problems Detected: %d\n", $problem_count
    printf "  PC Valid: "
    if $pc_valid == 1
        printf "Yes\n"
    else
        printf "No\n"
    end
    printf "  SP Valid: "
    if $sp_valid == 1
        printf "Yes\n"
    else
        printf "No\n"
    end
    printf "  LR Valid: "
    if $lr_valid == 1
        printf "Yes\n"
    else
        printf "No\n"
    end
    
    printf "\nFor detailed analysis of specific areas, use:\n"
    printf "  - diagnose_fault_cause: Detailed fault analysis\n"
    printf "  - analyze_fault_smart: Smart fault analysis\n"
    printf "  - analyze_stack_smart: Smart stack analysis\n"
    printf "  - analyze_system: Integrated system analysis\n"
end
document generate_debug_report
Generate comprehensive debug report.
This function creates a detailed debug report containing:
  1. Report information (timestamp, target)
  2. System phase and context
  3. Register state (PC, LR, SP, CONTROL, PRIMASK, etc.)
  4. Fault status (if active fault)
  5. Memory validation (PC, SP, LR address ranges)
  6. Detected problems summary
  7. Recommended actions (prioritized)
  8. Phase-specific information
  9. Call stack guidance

The report provides a complete snapshot of the system state
and guides you to appropriate analysis functions.

[Requires stopped target] - Reads registers and generates report.
Note: This report is displayed in GDB console. To save to file,
      use GDB logging: 'set logging file report.txt' then 'set logging on'.
end

# ============================================================================
# Initialization Message
# ============================================================================
printf "\n========================================\n"
printf "  Cortex-M4 Smart Integrated Analysis Loaded\n"
printf "  Phase 4.1: Smart Integrated Analysis\n"
printf "  Phase 4.2: Automated Debugging Workflow\n"
printf "  Phase 4.3: Professional Fault Cause Analysis\n"
printf "========================================\n"
printf "\n"
printf "Available commands:\n"
printf "\n"
printf "[Requires stopped target] - Smart analysis commands:\n"
printf "  analyze_fault_smart  - Smart fault analysis with auto-detection\n"
printf "  analyze_stack_smart  - Smart stack analysis with auto-detection\n"
printf "  analyze_system       - Integrated system-wide analysis\n"
printf "\n"
printf "[Requires stopped target] - Automated workflow:\n"
printf "  auto_debug           - Automated debugging workflow\n"
printf "  generate_debug_report - Generate comprehensive debug report\n"
printf "\n"
printf "[Requires stopped target] - Professional fault diagnosis:\n"
printf "  diagnose_fault_cause   - Professional fault cause diagnosis\n"
printf "  analyze_fault_address  - Deep analysis of fault address\n"
printf "  suggest_fault_solution - Fault solution recommendations\n"
printf "  recover_fault_context  - Fault context recovery attempt\n"
printf "\n"
printf "Use 'help <command>' for detailed information.\n"
printf "========================================\n"
printf "\n"

