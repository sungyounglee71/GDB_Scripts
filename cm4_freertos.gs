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
# Cortex-M4 FreeRTOS Detection and Context Analysis
# ============================================================================
# Phase 1: Smart Analysis Foundation
# FreeRTOS environment detection and context recognition
#
# [WARNING] TARGET-SPECIFIC TAILORING REQUIRED [WARNING]
# ============================================================================
# IMPORTANT: This script requires cm4_config.gs to be loaded first!
#            All target-specific configuration is managed in cm4_config.gs
#
# To tailor for your target:
#   1. Load cm4_config.gs first: source cm4_config.gs
#   2. Modify configuration variables in cm4_config.gs:
#      - FreeRTOS symbol names
#      - TCB structure offsets
#      - Linker script symbols
#      - Memory layout addresses
#   3. Use 'show_config' to verify your configuration
#   4. Use 'verify_config' to check if symbols exist
#
# See cm4_config.gs for detailed tailoring instructions.
# ============================================================================

# ============================================================================
# 1.1 FreeRTOS Environment Detection
# ============================================================================

# Check if FreeRTOS symbols exist in the program
define check_rtos_symbols
    printf "\n=== FreeRTOS Symbols ===\n"
    printf "pxCurrentTCB: "
    info address pxCurrentTCB
    printf "vTaskStartScheduler: "
    info address vTaskStartScheduler
    printf "xTaskGetSchedulerState: "
    info address xTaskGetSchedulerState
end
document check_rtos_symbols
Check if FreeRTOS symbols exist in the program.
[Can be used while running] - Only checks symbol table, does not access target memory.
Note: This function checks symbol existence but cannot programmatically determine if FreeRTOS is present.
Use detect_rtos_phase for actual runtime detection.
end

# Detect FreeRTOS phase (Pre-RTOS vs Post-RTOS)
define detect_rtos_phase
    printf "\n=== FreeRTOS Phase Detection ===\n"
    
    # Initialize result variable
    # -1: FreeRTOS not detected or not present
    # 0: FreeRTOS not started (Pre-RTOS)
    # 1: FreeRTOS started (Post-RTOS)
    set $rtos_started = -1
    
    # Method 1: Check pxCurrentTCB
    # pxCurrentTCB is a global variable that points to the current task's TCB
    # If it's NULL, FreeRTOS hasn't started
    # If it's non-NULL, FreeRTOS has started
    # If symbol doesn't exist, FreeRTOS might not be present
    
    # Try to get address of pxCurrentTCB
    # Note: We can't use dynamic variable references, so we need to check
    # if the symbol exists first by trying to read it
    
    # Try to read pxCurrentTCB value
    # If symbol exists, this will work
    # If symbol doesn't exist, GDB will show error but we continue
    set $pxCurrentTCB_value = 0
    set $pxCurrentTCB_valid = 0
    
    # Attempt to read pxCurrentTCB
    # We'll use a safe approach: try to get the address first
    printf "Method 1: Checking pxCurrentTCB...\n"
    
    # Try to read pxCurrentTCB directly
    # If it exists, we can read it
    # Note: We can't use try-catch, so we'll check if we can read it
    # by attempting to get its address
    #
    # Use configuration variable (set in cm4_config.gs)
    # If CONFIG_PXCURRENTTCB_ADDR is 0, try to read it
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        printf "Warning: CONFIG_PXCURRENTTCB_ADDR is 0, using default symbol\n"
        set $pxCurrentTCB_addr = &pxCurrentTCB
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    
    # If we got here, pxCurrentTCB exists
    # Now read its value
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "  pxCurrentTCB = NULL (0x%08x)\n", $pxCurrentTCB_value
        printf "  Status: FreeRTOS NOT STARTED (Pre-RTOS phase)\n"
        set $rtos_started = 0
    else
        printf "  pxCurrentTCB = 0x%08x (non-NULL)\n", $pxCurrentTCB_value
        printf "  Status: FreeRTOS STARTED (Post-RTOS phase)\n"
        set $rtos_started = 1
    end
    
    # Method 2: Try xTaskGetSchedulerState() if available
    # This is more reliable but requires the function to be callable
    printf "\nMethod 2: Checking scheduler state...\n"
    printf "  Note: xTaskGetSchedulerState() check requires function call\n"
    printf "  Use 'call xTaskGetSchedulerState()' manually if needed\n"
    printf "  Return values: 0=NOT_STARTED, 1=RUNNING, 2=SUSPENDED\n"
    
    # Summary
    printf "\n=== Detection Result ===\n"
    if $rtos_started == -1
        printf "FreeRTOS: NOT DETECTED\n"
        printf "  - pxCurrentTCB symbol not found\n"
        printf "  - FreeRTOS may not be present in this project\n"
    else
        if $rtos_started == 0
            printf "FreeRTOS: NOT STARTED (Pre-RTOS Phase)\n"
            printf "  - System is in initialization phase\n"
            printf "  - vTaskStartScheduler() has not been called yet\n"
        else
            printf "FreeRTOS: STARTED (Post-RTOS Phase)\n"
            printf "  - Multi-tasking is active\n"
            printf "  - Current task TCB: 0x%08x\n", $pxCurrentTCB_value
        end
    end
    
    printf "\nUse $rtos_started variable in other functions:\n"
    printf "  $rtos_started = -1: FreeRTOS not detected\n"
    printf "  $rtos_started = 0: Pre-RTOS phase\n"
    printf "  $rtos_started = 1: Post-RTOS phase\n"
end
document detect_rtos_phase
Detect FreeRTOS phase (Pre-RTOS vs Post-RTOS).
[Requires stopped target] - Reads pxCurrentTCB to determine if FreeRTOS has started.
Returns: $rtos_started (-1=not detected, 0=not started, 1=started)
[WARNING] TAILORING: If your project uses different symbol name for current task TCB,
modify the pxCurrentTCB reference in the function code.
Note: Requires pxCurrentTCB symbol (or equivalent) to exist. If symbol doesn't exist, returns -1.
end

# ============================================================================
# 1.2 Context Detection
# ============================================================================

# Detect current execution context
define detect_context
    printf "\n=== Context Detection ===\n"
    
    # Get PSR register
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    
    # Check Thread mode vs Handler mode
    printf "--- Execution Mode ---\n"
    if $ipsr == 0
        printf "Mode: Thread Mode\n"
        set $is_handler_mode = 0
    else
        printf "Mode: Handler Mode (Exception/Interrupt)\n"
        printf "  Active Exception: ISR_NUMBER = %d\n", $ipsr
        if $ipsr == 3
            printf "    -> HardFault\n"
        else
            if $ipsr == 4
                printf "    -> MemManage Fault\n"
            else
                if $ipsr == 5
                    printf "    -> BusFault\n"
                else
                    if $ipsr == 6
                        printf "    -> UsageFault\n"
                    else
                        if $ipsr >= 16
                            printf "    -> External Interrupt #%d\n", $ipsr - 16
                        end
                    end
                end
            end
        end
        set $is_handler_mode = 1
    end
    
    # Check MSP vs PSP (CONTROL.SPSEL bit)
    printf "\n--- Stack Pointer Selection ---\n"
    set $spsel = ($control >> 1) & 1
    if $spsel == 0
        printf "Active Stack: MSP (Main Stack Pointer)\n"
        printf "  SP = 0x%08x (MSP)\n", $sp
        set $active_stack_type = 0
        if $is_handler_mode == 1
            printf "  Context: Interrupt/Exception handler\n"
        else
            printf "  Context: Main thread (Pre-RTOS or privileged thread)\n"
        end
    else
        printf "Active Stack: PSP (Process Stack Pointer)\n"
        printf "  SP = 0x%08x (PSP)\n", $sp
        set $active_stack_type = 1
        printf "  Context: Task thread (Post-RTOS)\n"
    end
    
    # Check FreeRTOS phase
    printf "\n--- FreeRTOS Phase ---\n"
    # Call detect_rtos_phase to get $rtos_started
    # But we don't want to print everything again, so we'll check directly
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "Phase: Pre-RTOS (FreeRTOS not started)\n"
        set $rtos_phase = 0
    else
        printf "Phase: Post-RTOS (FreeRTOS started)\n"
        printf "  Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        set $rtos_phase = 1
    end
    
    # Summary
    printf "\n=== Context Summary ===\n"
    if $rtos_phase == 0
        printf "Context: Pre-RTOS initialization\n"
        printf "  - Single thread execution\n"
        printf "  - MSP only\n"
    else
        if $active_stack_type == 0
            printf "Context: Interrupt/Exception (Post-RTOS)\n"
            printf "  - Handler mode\n"
            printf "  - MSP stack\n"
        else
            printf "Context: Task execution (Post-RTOS)\n"
            printf "  - Thread mode\n"
            printf "  - PSP stack\n"
            printf "  - Current task: 0x%08x\n", $pxCurrentTCB_value
        end
    end
    
    # Store results in variables for other functions
    printf "\nContext variables available:\n"
    printf "  $is_handler_mode: %d (0=Thread, 1=Handler)\n", $is_handler_mode
    printf "  $active_stack_type: %d (0=MSP, 1=PSP)\n", $active_stack_type
    printf "  $rtos_phase: %d (0=Pre-RTOS, 1=Post-RTOS)\n", $rtos_phase
end
document detect_context
Detect current execution context.
[Requires stopped target] - Reads PSR, CONTROL registers and pxCurrentTCB.
Detects: Thread/Handler mode, MSP/PSP selection, Pre-RTOS/Post-RTOS phase.
Note: Sets context variables ($is_handler_mode, $active_stack_type, $rtos_phase) for use in other functions.
end

# Get current task information (Post-RTOS only)
define get_current_task
    printf "\n=== Current Task Information ===\n"
    
    # Check if FreeRTOS is started
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "No task information available.\n"
    else
        printf "Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        
        # Try to read TCB structure
        # FreeRTOS TCB structure (simplified, actual structure may vary)
        # We'll try to read common fields
        
        # TCB structure fields (offset may vary by FreeRTOS version)
        # Common fields:
        # - pxTopOfStack (offset 0, typically)
        # - xGenericListItem (for list management)
        # - uxPriority (task priority)
        # - pcTaskName (task name pointer, if configUSE_TRACE_FACILITY is enabled)
        
        printf "\n--- TCB Structure Fields ---\n"
        
        # Read TCB fields using configuration offsets
        # pxTopOfStack (offset 0)
        set $pxTopOfStack = *(void**)((char *)$pxCurrentTCB_value + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
        printf "\npxTopOfStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXTOP_OF_STACK, $pxTopOfStack
        
        # Read task priority using configuration offset
        set $uxPriority = *(uint32_t*)((char *)$pxCurrentTCB_value + $CONFIG_TCB_OFFSET_UXPRIORITY)
        printf "\nuxPriority (offset %d): %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY, $uxPriority
        
        # Read task name (NOTE: pcTaskName is an array, not a pointer!)
        # Task name is stored as char pcTaskName[16] at offset CONFIG_TCB_OFFSET_PCTASKNAME
        printf "\n--- Task Name (if available) ---\n"
        if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
            # Read task name as string (array, not pointer)
            set $task_name_addr = (char *)$pxCurrentTCB_value + $CONFIG_TCB_OFFSET_PCTASKNAME
            printf "Task Name (offset %d): \"", $CONFIG_TCB_OFFSET_PCTASKNAME
            printf "%s", $task_name_addr
            printf "\"\n"
        else
            printf "Task name: N/A (configUSE_TRACE_FACILITY disabled)\n"
        end
        
        # Read pxStack if needed
        if $CONFIG_TCB_OFFSET_PXSTACK != 0
            set $pxStack = *(void**)((char *)$pxCurrentTCB_value + $CONFIG_TCB_OFFSET_PXSTACK)
            printf "\npxStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXSTACK, $pxStack
        end
        
        # Read pxEndOfStack if needed
        if $CONFIG_TCB_OFFSET_PXENDOFSTACK != 0
            set $pxEndOfStack = *(void**)((char *)$pxCurrentTCB_value + $CONFIG_TCB_OFFSET_PXENDOFSTACK)
            printf "pxEndOfStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXENDOFSTACK, $pxEndOfStack
        end
        
        # Show current stack pointer
        printf "\n--- Current Stack Information ---\n"
        set $spsel = ($control >> 1) & 1
        if $spsel == 1
            printf "Active Stack: PSP = 0x%08x\n", $sp
            printf "Task Stack Pointer matches PSP.\n"
        else
            printf "Active Stack: MSP = 0x%08x\n", $sp
            printf "Note: Currently in interrupt/exception context (MSP).\n"
            printf "Task stack (PSP) may be different.\n"
        end
    end
end
document get_current_task
Get current task information (Post-RTOS only).
[Requires stopped target] - Reads pxCurrentTCB and TCB structure.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version (v9.x vs v10.x)
  - Use 'ptype /o tskTCB' to find exact offsets for your version
  - Task name offset depends on FreeRTOS version and configUSE_TRACE_FACILITY
  - Modify offsets in function code for your specific FreeRTOS version
end

# ============================================================================
# 1.3 Stack Pointer Analysis
# ============================================================================

# Get active stack pointer information
define get_active_stack
    printf "\n=== Active Stack Analysis ===\n"
    
    # Get CONTROL register
    set $spsel = ($control >> 1) & 1
    
    # Get current stack pointer
    set $current_sp = (unsigned int)$sp
    
    # Determine stack type
    if $spsel == 0
        printf "Active Stack: MSP (Main Stack Pointer)\n"
        printf "  SP (MSP) = 0x%08x\n", $current_sp
        set $stack_type = 0
        set $stack_name = "MSP"
        
        # Check if we're in handler mode
        # IPSR is bits [8:0] of xPSR register
        set $ipsr = $xpsr & 0x1FF
        if $ipsr == 0
            printf "  Context: Thread mode (privileged, Pre-RTOS or main thread)\n"
        else
            printf "  Context: Handler mode (Exception/Interrupt)\n"
            printf "  Active Exception: ISR_NUMBER = %d\n", $ipsr
        end
    else
        printf "Active Stack: PSP (Process Stack Pointer)\n"
        printf "  SP (PSP) = 0x%08x\n", $current_sp
        set $stack_type = 1
        set $stack_name = "PSP"
        printf "  Context: Thread mode (Task execution, Post-RTOS)\n"
        
        # Try to get current task information
        # [WARNING] TAILORING: If your project uses different symbol name, modify this line
        # Use configuration variable (set in cm4_config.gs)
        if $CONFIG_PXCURRENTTCB_ADDR == 0
            set $pxCurrentTCB_addr = &pxCurrentTCB
            set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
        else
            set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
        end
        set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
        if $pxCurrentTCB_value != 0
            printf "  Current Task TCB: 0x%08x\n", $pxCurrentTCB_value
        end
    end
    
    # Get stack boundaries (if available from linker script)
    printf "\n--- Stack Boundary Information ---\n"
    printf "\nTypical Cortex-M4 stack layout:\n"
    printf "  - Stack grows downward (toward lower addresses)\n"
    printf "  - Stack end is typically at top of RAM\n"
    
    # Use configuration variable (set in cm4_config.gs)
    # If CONFIG_ESTACK_ADDR is 0, try to read it
    set $estack_addr = $CONFIG_ESTACK_ADDR
    if $estack_addr == 0
        printf "\nWarning: CONFIG_ESTACK_ADDR is 0, using default symbol\n"
        set $estack_addr = &_estack
        # Update config for next time
        set $CONFIG_ESTACK_ADDR = $estack_addr
    end
    
    if $estack_addr != 0
        printf "\nStack end symbol: %s\n", $CONFIG_STACK_END_SYMBOL_NAME
        printf "Stack end address: 0x%08x\n", $estack_addr
        
        # Calculate stack usage
        printf "\n--- Stack Usage Calculation ---\n"
        set $stack_used = $estack_addr - $current_sp
        if $stack_used > 0
            printf "Stack used: %d bytes (0x%x)\n", $stack_used, $stack_used
            printf "Stack remaining: %d bytes (0x%x)\n", $current_sp - ($estack_addr - 0x2000), $current_sp - ($estack_addr - 0x2000)
        else
            printf "Warning: SP above stack end - possible corruption\n"
        end
    else
        printf "\nWarning: Stack end symbol not found (update cm4_config.gs)\n"
    end
    
    # Check stack alignment (Cortex-M4 requires 8-byte alignment)
    printf "\n--- Stack Alignment Check ---\n"
    set $sp_aligned = $current_sp & 0x7
    if $sp_aligned == 0
        printf "Stack Pointer: PROPERLY ALIGNED (8-byte aligned)\n"
        printf "  SP = 0x%08x (aligned)\n", $current_sp
    else
        printf "Stack Pointer: MISALIGNED (WARNING!)\n"
        printf "  SP = 0x%08x (not 8-byte aligned)\n", $current_sp
        printf "  Cortex-M4 requires 8-byte stack alignment.\n"
        printf "  This may cause faults or unexpected behavior.\n"
    end
    
    # Summary
    printf "\n=== Stack Summary ===\n"
    printf "Active Stack: %s\n", $stack_name
    printf "Stack Pointer: 0x%08x\n", $current_sp
    printf "Stack Type: %d (0=MSP, 1=PSP)\n", $stack_type
    if $sp_aligned == 0
        printf "Alignment: OK\n"
    else
        printf "Alignment: MISALIGNED (ERROR)\n"
    end
    
    # Store results
    printf "\nStack variables available:\n"
    printf "  $stack_type: %d (0=MSP, 1=PSP)\n", $stack_type
    printf "  $current_sp: 0x%08x\n", $current_sp
end
document get_active_stack
Get active stack pointer information.
[Requires stopped target] - Reads CONTROL register and stack pointer.
Analyzes: MSP vs PSP, stack alignment, stack boundaries.
[WARNING] TAILORING REQUIRED:
  - Stack boundary symbol (_estack) may have different name in your linker script
  - Check your linker script (.ld file) for actual stack end symbol name
  - Common alternatives: __stack_end__, __StackTop, __stack, _stack_end
  - Modify symbol reference in function code if different
Note: Sets stack variables ($stack_type, $current_sp) for use in other functions.
end

# ============================================================================
# Phase 2: Pre-RTOS Fault Analysis
# ============================================================================

# Analyze fault in Pre-RTOS environment
define analyze_fault_pre_rtos
    printf "\n=== Pre-RTOS Fault Analysis ===\n"
    
    # 1. Pre-RTOS 환경 확인
    printf "\n--- Phase Detection ---\n"
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value != 0
        printf "WARNING: FreeRTOS appears to be started (pxCurrentTCB = 0x%08x)\n", $pxCurrentTCB_value
        printf "This function is designed for Pre-RTOS analysis.\n"
        printf "Consider using Post-RTOS analysis tools instead.\n"
        printf "Continuing with analysis anyway...\n"
    else
        printf "Phase: Pre-RTOS (FreeRTOS not started) [OK]\n"
    end
    
    # 2. 기본 Fault 정보 (show_scb 활용)
    printf "\n--- Fault Information ---\n"
    # PSR 레지스터에서 IPSR 필드 추출
    # IPSR is bits [8:0] of xPSR register
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    printf "Current IPSR (ISR_NUMBER) = %d\n", $isr_number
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
                else
                    printf "No active Fault (ISR_NUMBER = %d)\n", $isr_number
                end
            end
        end
    end
    
    # Fault 상태 레지스터 읽기 (show_fault_status와 유사하지만 간단히)
    if $isr_number >= 3 && $isr_number <= 6
        set $cfsr = *(uint32_t*)0xE000ED28
        printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
        
        if $isr_number == 3
            # HardFault
            set $hfsr = *(uint32_t*)0xE000ED2C
            printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
            if (($hfsr >> 30) & 1) == 1
                printf "  FORCED = 1 (Forced hard fault)\n"
                if (($cfsr >> 7) & 1) == 1
                    printf "  MMFAR = 0x%08x\n", *(uint32_t*)0xE000ED34
                end
                if (($cfsr >> 15) & 1) == 1
                    printf "  BFAR = 0x%08x\n", *(uint32_t*)0xE000ED38
                end
            end
        else
            if $isr_number == 4
                # MemManage Fault
                if (($cfsr >> 7) & 1) == 1
                    printf "  MMFAR = 0x%08x\n", *(uint32_t*)0xE000ED34
                end
            else
                if $isr_number == 5
                    # BusFault
                    if (($cfsr >> 15) & 1) == 1
                        printf "  BFAR = 0x%08x\n", *(uint32_t*)0xE000ED38
                    else
                        printf "  Imprecise fault - BFAR not valid\n"
                    end
                end
            end
        end
    end
    
    # 3. MSP 스택 분석
    printf "\n--- MSP Stack Analysis ---\n"
    set $spsel = ($control >> 1) & 1
    
    if $spsel != 0
        printf "WARNING: PSP is active, but Pre-RTOS should use MSP only!\n"
        printf "  This may indicate FreeRTOS has started.\n"
    end
    
    set $msp = (unsigned int)$sp
    printf "MSP (SP) = 0x%08x\n", $msp
    
    # 스택 경계 확인 (링커 스크립트 심볼)
    printf "\n--- Stack Boundary Check ---\n"
    
    # Use configuration variable (set in cm4_config.gs)
    # If CONFIG_ESTACK_ADDR is 0, try to read it
    set $estack_addr = $CONFIG_ESTACK_ADDR
    if $estack_addr == 0
        printf "[WARNING]  CONFIG_ESTACK_ADDR is 0. Attempting to read _estack...\n"
        printf "[WARNING]  If this fails, update cm4_config.gs with your symbol name.\n"
        set $estack_addr = &_estack
        # Update config for next time
        set $CONFIG_ESTACK_ADDR = $estack_addr
    end
    
    if $estack_addr != 0
        printf "Stack end symbol: %s\n", $CONFIG_STACK_END_SYMBOL_NAME
        printf "Stack end address: 0x%08x\n", $estack_addr
        
        # 스택 사용량 계산
        printf "\n--- Stack Usage Calculation ---\n"
        printf "Stack grows downward (toward lower addresses).\n"
        printf "Current MSP = 0x%08x\n", $msp
        set $stack_used = $estack_addr - $msp
        if $stack_used > 0
            printf "Stack used: %d bytes (0x%x)\n", $stack_used, $stack_used
        else
            printf "Warning: SP above stack end - possible corruption\n"
        end
    else
        printf "[WARNING]  Stack end symbol not found.\n"
        printf "[WARNING]  Update cm4_config.gs with your stack end symbol name.\n"
        printf "[WARNING]  Common symbol: _estack\n"
        printf "\n--- Stack Usage Estimation ---\n"
        printf "Stack grows downward (toward lower addresses).\n"
        printf "Current MSP = 0x%08x\n", $msp
        printf "Note: Stack end address depends on your linker script.\n"
    end
    
    # 스택 내용 덤프 (상위 16 words)
    printf "\n--- Stack Content (top 16 words from MSP) ---\n"
    printf "Address    Value       (interpreted as address)\n"
    set $stack_addr = $msp
    set $i = 0
    set $max_words = 16
    while $i < $max_words
        set $stack_value = *(uint32_t*)$stack_addr
        printf "0x%08x:  0x%08x  ", $stack_addr, $stack_value
        # 주소 범위 체크 (설정 변수 사용)
        if $stack_value >= $CONFIG_FLASH_START && $stack_value < $CONFIG_FLASH_END
            printf "(Flash: 0x%08x)", $stack_value
        else
            if $stack_value >= $CONFIG_SRAM_START && $stack_value < $CONFIG_SRAM_END
                printf "(SRAM: 0x%08x)", $stack_value
            else
                if $stack_value >= $CONFIG_PERIPHERAL_START && $stack_value < $CONFIG_PERIPHERAL_END
                    printf "(Peripheral: 0x%08x)", $stack_value
                end
            end
        end
        printf "\n"
        set $stack_addr = $stack_addr + 4
        set $i = $i + 1
    end
    
    # 4. 초기화 함수 컨텍스트 확인
    printf "\n--- Initialization Function Context ---\n"
    printf "Call stack (backtrace):\n"
    # backtrace는 스택이 손상된 경우 실패할 수 있지만 계속 진행
    backtrace
    
    # 현재 실행 위치 정보
    printf "\n--- Current Execution Context ---\n"
    printf "PC = 0x%08x\n", $pc
    printf "LR = 0x%08x\n", $lr
    printf "SP = 0x%08x (MSP)\n", $sp
    
    # 5. 하드웨어 설정 상태 확인
    printf "\n--- Hardware Configuration Status ---\n"
    
    # CONTROL 레지스터
    printf "CONTROL = 0x%08x\n", $control
    printf "  SPSEL = %d (0=MSP, 1=PSP)\n", ($control >> 1) & 1
    printf "  nPRIV = %d (0=Privileged, 1=Unprivileged)\n", ($control >> 0) & 1
    
    # PRIMASK, BASEPRI, FAULTMASK
    printf "PRIMASK = 0x%08x (IRQ disabled: %d)\n", $primask, $primask
    printf "BASEPRI = 0x%08x\n", $basepri
    printf "FAULTMASK = 0x%08x\n", $faultmask
    
    # VTOR (Vector Table Offset Register)
    set $vtor = *(uint32_t*)0xE000ED08
    printf "VTOR = 0x%08x (Vector table base address)\n", $vtor
    if $vtor == 0
        printf "  WARNING: VTOR is 0, using default vector table at 0x00000000\n"
    else
        printf "  Vector table at: 0x%08x\n", $vtor
    end
    
    # 6. 메모리 맵 검증
    printf "\n--- Memory Map Verification ---\n"
    
    # 일반적인 Cortex-M4 메모리 맵
    printf "Typical Cortex-M4 memory map:\n"
    printf "  Flash:   0x%08x - 0x%08x (from config)\n", $CONFIG_FLASH_START, $CONFIG_FLASH_END
    printf "  SRAM:   0x%08x - 0x%08x (from config)\n", $CONFIG_SRAM_START, $CONFIG_SRAM_END
    printf "  Peripheral: 0x%08x - 0x%08x (from config)\n", $CONFIG_PERIPHERAL_START, $CONFIG_PERIPHERAL_END
    printf "  System:  0xE0000000 - 0xE00FFFFF (SCB, SysTick, etc.)\n"
    
    # PC, SP, LR 주소 범위 검증
    printf "\nAddress Range Validation:\n"
    if $pc >= $CONFIG_FLASH_START && $pc < $CONFIG_FLASH_END
        printf "  PC = 0x%08x [OK] (Flash range)\n", $pc
    else
        printf "  PC = 0x%08x [WARNING] (Outside typical Flash range)\n", $pc
    end
    
    if $msp >= $CONFIG_SRAM_START && $msp < $CONFIG_SRAM_END
        printf "  MSP = 0x%08x [OK] (SRAM range)\n", $msp
    else
        printf "  MSP = 0x%08x [WARNING] (Outside typical SRAM range)\n", $msp
    end
    
    if $lr >= $CONFIG_FLASH_START && $lr < $CONFIG_FLASH_END
        printf "  LR = 0x%08x [OK] (Flash range)\n", $lr
    else
        printf "  LR = 0x%08x [WARNING] (Outside typical Flash range)\n", $lr
    end
    
    # 요약
    printf "\n=== Analysis Summary ===\n"
    printf "Phase: Pre-RTOS\n"
    printf "Active Fault: ISR_NUMBER = %d\n", $isr_number
    printf "Stack: MSP = 0x%08x\n", $msp
    printf "Execution: PC = 0x%08x\n", $pc
    printf "\nNext steps:\n"
    printf "  1. Review fault status registers above\n"
    printf "  2. Check stack content for corruption\n"
    printf "  3. Verify call stack (backtrace) for initialization sequence\n"
    printf "  4. Check hardware configuration if needed\n"
    printf "  5. Use 'show_scb' for detailed SCB register information\n"
end
document analyze_fault_pre_rtos
Analyze fault in Pre-RTOS environment.
This function provides comprehensive analysis for faults occurring before FreeRTOS starts.
Analysis includes:
  1. Pre-RTOS phase verification
  2. Basic fault information (Fault status registers)
  3. MSP stack analysis (stack content, boundaries)
  4. Initialization function context (backtrace)
  5. Hardware configuration status (CONTROL, PRIMASK, VTOR, etc.)
  6. Memory map verification (address range validation)
[Requires stopped target] - Reads registers and memory from the target.
[WARNING] TAILORING: Stack boundary symbol (_estack) may need adjustment for your linker script.
Note: This function is designed for Pre-RTOS analysis. If FreeRTOS has started, consider Post-RTOS tools.
end

# ============================================================================
# Phase 2.2: Initialization Sequence Verification
# ============================================================================

# Verify initialization sequence
define verify_init_sequence
    printf "\n=== Initialization Sequence Verification ===\n"
    
    # 1. 클럭 설정 확인
    printf "\n--- Clock Configuration ---\n"
    printf "Note: Clock registers are MCU-specific\n"
    printf "      This function checks common Cortex-M4 system registers.\n"
    printf "      For MCU-specific clock registers, check your MCU datasheet.\n"
    
    # SysTick 클럭 소스 확인 (시스템 클럭 사용 여부)
    set $stcsr = *(uint32_t*)0xE000E010
    set $clksource = ($stcsr >> 2) & 1
    printf "SysTick CLKSOURCE = %d (0=External, 1=Processor clock)\n", $clksource
    if $clksource == 1
        printf "  [OK] SysTick using processor clock\n"
    else
        printf "  [WARNING] SysTick using external clock (may indicate clock not configured)\n"
    end
    
    # 2. 메모리 맵 설정 확인
    printf "\n--- Memory Map Configuration ---\n"
    
    # VTOR 확인
    set $vtor = *(uint32_t*)0xE000ED08
    printf "VTOR = 0x%08x\n", $vtor
    if $vtor == 0
        printf "  [WARNING] VTOR is 0, using default vector table at 0x00000000\n"
        printf "     Vector table should typically be at Flash base (0x%08x)\n", $CONFIG_FLASH_START
    else
        if $vtor >= $CONFIG_FLASH_START && $vtor < $CONFIG_FLASH_END
            printf "  [OK] Vector table at Flash address: 0x%08x\n", $vtor
        else
            printf "  [WARNING] Vector table at unusual address: 0x%08x\n", $vtor
        end
    end
    
    # 메모리 맵 검증 (PC, SP, LR)
    printf "\nMemory Map Validation:\n"
    if $pc >= $CONFIG_FLASH_START && $pc < $CONFIG_FLASH_END
        printf "  PC = 0x%08x [OK] (Flash range)\n", $pc
    else
        printf "  PC = 0x%08x [WARNING] (Outside typical Flash range)\n", $pc
    end
    
    set $msp = (unsigned int)$sp
    if $msp >= $CONFIG_SRAM_START && $msp < $CONFIG_SRAM_END
        printf "  MSP = 0x%08x [OK] (SRAM range)\n", $msp
    else
        printf "  MSP = 0x%08x [WARNING] (Outside typical SRAM range)\n", $msp
    end
    
    if $lr >= $CONFIG_FLASH_START && $lr < $CONFIG_FLASH_END
        printf "  LR = 0x%08x [OK] (Flash range)\n", $lr
    else
        printf "  LR = 0x%08x [WARNING] (Outside typical Flash range)\n", $lr
    end
    
    # 3. 인터럽트 벡터 테이블 확인
    printf "\n--- Interrupt Vector Table ---\n"
    set $vector_table_base = $vtor
    if $vector_table_base == 0
        set $vector_table_base = 0x00000000
    end
    
    printf "Vector table base: 0x%08x\n", $vector_table_base
    
    # Reset handler 주소 확인
    set $reset_handler = *(uint32_t*)((char *)$vector_table_base + 4)
    printf "Reset Handler: 0x%08x\n", $reset_handler
    if $reset_handler >= $CONFIG_FLASH_START && $reset_handler < $CONFIG_FLASH_END
        printf "  [OK] Reset handler in Flash range\n"
    else
        printf "  [WARNING] Reset handler at unusual address\n"
    end
    
    # HardFault handler 주소 확인
    set $hardfault_handler = *(uint32_t*)((char *)$vector_table_base + 12)
    printf "HardFault Handler: 0x%08x\n", $hardfault_handler
    if $hardfault_handler >= $CONFIG_FLASH_START && $hardfault_handler < $CONFIG_FLASH_END
        printf "  [OK] HardFault handler in Flash range\n"
    else
        printf "  [WARNING] HardFault handler at unusual address\n"
    end
    
    # 4. 하드웨어 초기화 상태 확인
    printf "\n--- Hardware Initialization Status ---\n"
    
    # CONTROL 레지스터
    printf "CONTROL = 0x%08x\n", $control
    set $spsel = ($control >> 1) & 1
    set $npriv = ($control >> 0) & 1
    printf "  SPSEL = %d (0=MSP, 1=PSP)\n", $spsel
    if $spsel == 0
        printf "    [OK] Using MSP (expected for Pre-RTOS)\n"
    else
        printf "    [WARNING] Using PSP (unexpected for Pre-RTOS)\n"
    end
    printf "  nPRIV = %d (0=Privileged, 1=Unprivileged)\n", $npriv
    if $npriv == 0
        printf "    [OK] Privileged mode (expected for Pre-RTOS)\n"
    else
        printf "    [WARNING] Unprivileged mode (unexpected for Pre-RTOS)\n"
    end
    
    # PRIMASK, BASEPRI, FAULTMASK
    printf "PRIMASK = 0x%08x (IRQ disabled: %d)\n", $primask, $primask
    if $primask == 0
        printf "  [OK] Interrupts enabled\n"
    else
        printf "  [WARNING] Interrupts disabled (PRIMASK = 1)\n"
    end
    
    printf "BASEPRI = 0x%08x\n", $basepri
    if $basepri == 0
        printf "  [OK] No base priority masking\n"
    else
        printf "  [WARNING] Base priority masking active (BASEPRI = 0x%02x)\n", $basepri
    end
    
    printf "FAULTMASK = 0x%08x\n", $faultmask
    if $faultmask == 0
        printf "  [OK] Faults not masked\n"
    else
        printf "  [WARNING] Faults masked (FAULTMASK = 1)\n"
    end
    
    # SysTick 상태
    printf "\nSysTick Status:\n"
    set $stcsr = *(uint32_t*)0xE000E010
    set $enable = ($stcsr >> 0) & 1
    set $tickint = ($stcsr >> 1) & 1
    printf "  ENABLE = %d\n", $enable
    printf "  TICKINT = %d\n", $tickint
    if $enable == 1
        printf "    [WARNING] SysTick enabled (may indicate RTOS started)\n"
    else
        printf "    [OK] SysTick disabled (expected for Pre-RTOS)\n"
    end
    
    # 요약
    printf "\n=== Verification Summary ===\n"
    printf "Vector table: 0x%08x\n", $vtor
    printf "Stack: MSP = 0x%08x\n", $msp
    printf "Execution: PC = 0x%08x\n", $pc
    if $primask == 0
        printf "Interrupts: Enabled\n"
    else
        printf "Interrupts: Disabled\n"
    end
    printf "\nReview warnings ([WARNING]) above for potential initialization issues.\n"
end
document verify_init_sequence
Verify initialization sequence in Pre-RTOS environment.
This function checks:
  1. Clock configuration (SysTick clock source)
  2. Memory map configuration (VTOR, address ranges)
  3. Interrupt vector table (Reset handler, HardFault handler)
  4. Hardware initialization status (CONTROL, PRIMASK, BASEPRI, FAULTMASK, SysTick)
[Requires stopped target] - Reads registers and memory from the target.
[WARNING] NOTE: Clock configuration registers are MCU-specific. This function checks common Cortex-M4 system registers only.
Note: For MCU-specific clock registers, refer to your MCU datasheet.
end

# Check hardware configuration
define check_hardware_config
    printf "\n=== Hardware Configuration Check ===\n"
    
    # 1. 클럭 설정 레지스터
    printf "\n--- Clock Configuration ---\n"
    printf "[WARNING]  NOTE: Clock configuration is MCU-specific.\n"
    printf "      This function checks Cortex-M4 system-level clock indicators.\n"
    printf "      For detailed MCU clock registers, check your MCU datasheet.\n"
    
    # SysTick 클럭 소스
    set $stcsr = *(uint32_t*)0xE000E010
    set $clksource = ($stcsr >> 2) & 1
    printf "SysTick CLKSOURCE = %d\n", $clksource
    if $clksource == 0
        printf "  Clock source: External reference clock\n"
    else
        printf "  Clock source: Processor clock\n"
    end
    
    # SysTick calibration (10ms 값)
    set $stcr = *(uint32_t*)0xE000E01C
    if $stcr != 0
        set $tenms = ($stcr >> 0) & 0xFFFFFF
        printf "SysTick calibration (TENMS) = %d\n", $tenms
        if $tenms != 0
            printf "  [OK] 10ms calibration value available\n"
        end
    end
    
    # 2. 메모리 보호 설정
    printf "\n--- Memory Protection (MPU) ---\n"
    printf "[WARNING]  NOTE: MPU configuration is MCU-specific.\n"
    printf "      This function checks MPU presence and status.\n"
    
    # MPU Type Register (0xE000ED90)
    # Bit [0] SEPARATE: 0=Unified MPU, 1=Separate instruction/data MPU
    # Bits [15:8] DREGION: Number of data regions (MPU presence indicator)
    # Bits [7:0] IREGION: Number of instruction regions (if SEPARATE=1)
    set $mpu_type = *(uint32_t*)0xE000ED90
    set $mpu_separate = ($mpu_type >> 0) & 1
    set $mpu_dregion = (($mpu_type >> 8) & 0xFF)
    set $mpu_iregion = (($mpu_type >> 0) & 0xFF)
    
    # MPU 존재 여부 판단: DREGION 필드가 0이 아니면 MPU 존재
    set $mpu_present = 0
    if $mpu_dregion != 0
        set $mpu_present = 1
    end
    
    printf "MPU Type Register (0xE000ED90) = 0x%08x\n", $mpu_type
    printf "  DREGION (bits [15:8]): %d", $mpu_dregion
    if $mpu_dregion != 0
        printf " (MPU present indicator)\n"
    else
        printf " (MPU not present)\n"
    end
    
    if $mpu_present == 1
        printf "  MPU Present: Yes (DREGION = %d != 0)\n", $mpu_dregion
        printf "  MPU Type: "
        if $mpu_separate == 1
            printf "Separate instruction/data MPU\n"
            printf "  Instruction regions: %d\n", $mpu_iregion
        else
            printf "Unified MPU\n"
        end
        printf "  Data regions: %d\n", $mpu_dregion
    else
        printf "  MPU Present: No (DREGION = 0)\n"
        printf "  [NOTE] This MCU does not have MPU\n"
    end
    
    # MPU Control Register (MPU가 존재하는 경우에만 읽기 시도)
    # MPU가 비활성화되어 있어도 정보 출력
    if $mpu_present == 1
        set $mpu_ctrl = *(uint32_t*)0xE000ED94
        set $mpu_enable = ($mpu_ctrl >> 0) & 1
        set $mpu_hfnmiena = ($mpu_ctrl >> 1) & 1
        set $mpu_privdefena = ($mpu_ctrl >> 2) & 1
        
        printf "\nMPU Control Register (0xE000ED94) = 0x%08x\n", $mpu_ctrl
        printf "  ENABLE (bit [0]): %d", $mpu_enable
        if $mpu_enable == 1
            printf " (MPU is enabled/active)\n"
            printf "    [WARNING] MPU is active and protecting memory\n"
        else
            printf " (MPU is disabled/inactive)\n"
            printf "    [OK] MPU disabled (expected for Pre-RTOS or when not using MPU)\n"
        end
        printf "  HFNMIENA = %d (HardFault/NMI enable)\n", $mpu_hfnmiena
        if $mpu_hfnmiena == 1
            printf "    [NOTE] MPU enabled for HardFault and NMI handlers\n"
        end
        printf "  PRIVDEFENA = %d (Privileged default memory map enable)\n", $mpu_privdefena
        if $mpu_privdefena == 1
            printf "    [NOTE] Privileged mode uses default memory map when no region matches\n"
        else
            printf "    [NOTE] Privileged mode requires explicit MPU region for memory access\n"
        end
        
        # MPU Region 구성 정보 출력
        printf "\n--- MPU Region Configuration ---\n"
        set $region_idx = 0
        set $active_regions = 0
        set $enabled_regions = 0
        
        while $region_idx < $mpu_dregion
            # MPU Region Number Register (0xE000ED98)
            set $mpu_rnr = 0xE000ED98
            set $mpu_rbar = 0xE000ED9C
            set $mpu_rasr = 0xE000EDA0
            
            # Region 선택
            set *(uint32_t*)$mpu_rnr = $region_idx
            
            # Region Base Address Register (RBAR) 읽기
            # ARM Cortex-M4 MPU RBAR Register (0xE000ED9C):
            # Bits [31:5]: ADDR - Base address (32-byte aligned, bits [4:0] must be 0)
            # Bit [4]: VALID - Valid bit (when 1, REGION field updates RNR)
            # Bits [3:0]: REGION - Region number (when VALID=1, updates RNR)
            set $rbar = *(uint32_t*)$mpu_rbar
            set $region_base = $rbar & 0xFFFFFFE0
            set $valid = ($rbar >> 4) & 1
            set $region_number = ($rbar >> 0) & 0xF
            
            # Region Attribute and Size Register (RASR) 읽기
            # ARM Cortex-M4 MPU RASR Register (0xE000EDA0):
            # Bit [31]: ENABLE - Region enable (1=활성화, 0=비활성화)
            # Bits [30:28]: SIZE - Region size field 상위 3비트
            # Bits [27:20]: SRD - Sub-region disable (8 bits, SRD[7:0], 각 비트가 1이면 해당 서브리전 비활성화)
            # Bit [19]: B - Bufferable (1=버퍼링 가능)
            # Bit [18]: C - Cacheable (1=캐시 가능)
            # Bit [17]: S - Shareable (1=공유 가능)
            # Bits [16:15]: TEX[1:0] - Type extension field 하위 2비트 (TEX[2:0] 전체는 C, B와 함께 조합)
            # Bit [14]: AP[2] - Access Permission 상위 비트
            # Bits [13:12]: AP[1:0] - Access Permission 하위 비트 (AP[2:0] 전체 3비트)
            # Bit [11]: XN - Execute Never (1=실행 불가, 0=실행 가능)
            # Bits [10:5]: RESERVED - 예약된 비트
            # Bits [4:0]: SIZE 하위 비트로 연결됨 (일반적으로는 bits [30:28]만 사용)
            set $rasr = *(uint32_t*)$mpu_rasr
            set $region_enable = ($rasr >> 31) & 1
            # SIZE: bits [30:28] (3비트, 값 범위 0-7)
            # 영역 크기는 2^(SIZE + 1) 바이트
            # 예: SIZE=4 → 2^(4+1) = 32바이트, SIZE=7 → 2^(7+1) = 256바이트
            set $region_size = (($rasr >> 28) & 0x7)
            set $region_size_bytes = 1 << ($region_size + 1)
            set $region_end = $region_base + $region_size_bytes - 1
            set $srd = (($rasr >> 20) & 0xFF)
            set $b = (($rasr >> 19) & 1)
            set $c = (($rasr >> 18) & 1)
            set $s = (($rasr >> 17) & 1)
            set $tex = (($rasr >> 15) & 0x3)
            set $ap = (($rasr >> 12) & 0x7)
            set $xn = (($rasr >> 11) & 1)
            
            if $region_enable == 1
                set $enabled_regions = $enabled_regions + 1
            end
            set $active_regions = $active_regions + 1
            
            printf "\n  Region %d:\n", $region_idx
            printf "    Base Address: 0x%08x\n", $region_base
            printf "    End Address:   0x%08x\n", $region_end
            printf "    Size:          %d bytes (0x%x)\n", $region_size_bytes, $region_size_bytes
            printf "    Address Range: 0x%08x - 0x%08x\n", $region_base, $region_end
            printf "    Enable:        %d", $region_enable
            if $region_enable == 1
                printf " (Active)\n"
            else
                printf " (Disabled)\n"
            end
            printf "    Valid:         %d\n", $valid
            
            # Access Permission
            printf "    Access Permission (AP): "
            if $ap == 0
                printf "0x%x - No access (Privileged/User)\n", $ap
            else
                if $ap == 1
                    printf "0x%x - Privileged R/W, User No access\n", $ap
                else
                    if $ap == 2
                        printf "0x%x - Privileged R/W, User Read-only\n", $ap
                    else
                        if $ap == 3
                            printf "0x%x - Full access (Privileged/User)\n", $ap
                        else
                            if $ap == 5
                                printf "0x%x - Privileged R/W, User Read-only\n", $ap
                            else
                                if $ap == 6
                                    printf "0x%x - Privileged R/W, User No access\n", $ap
                                else
                                    printf "0x%x - Reserved\n", $ap
                                end
                            end
                        end
                    end
                end
            end
            
            # Execute Never
            printf "    Execute Never (XN): "
            if $xn == 1
                printf "Enabled (No execution)\n"
            else
                printf "Disabled (Executable)\n"
            end
            
            # Cache attributes
            printf "    Cache Attributes: TEX=%d, C=%d, B=%d, S=%d\n", $tex, $c, $b, $s
            
            # Sub-region disable (SRD)
            if $srd != 0
                printf "    Sub-region Disable (SRD): 0x%02x\n", $srd
            end
            
            set $region_idx = $region_idx + 1
        end
        
        printf "\n  Summary:\n"
        printf "    Total regions: %d\n", $mpu_dregion
        printf "    Enabled regions: %d\n", $enabled_regions
        printf "    Disabled regions: %d\n", $mpu_dregion - $enabled_regions
        
        if $mpu_enable == 1 && $enabled_regions == 0
            printf "    [WARNING] MPU is enabled but no regions are configured!\n"
        end
    else
        printf "\n[NOTE] MPU Control Register not available (MPU not present)\n"
    end
    
    # 3. 인터럽트 우선순위 설정
    printf "\n--- Interrupt Priority Configuration ---\n"
    
    # SHPR (System Handler Priority Registers)
    printf "System Handler Priority Registers:\n"
    set $shpr1 = *(uint32_t*)0xE000ED18
    set $shpr2 = *(uint32_t*)0xE000ED1C
    set $shpr3 = *(uint32_t*)0xE000ED20
    
    # MemManage, BusFault, UsageFault 우선순위
    set $memmanage_pri = ($shpr1 >> 0) & 0xFF
    set $busfault_pri = ($shpr1 >> 8) & 0xFF
    set $usagefault_pri = ($shpr1 >> 16) & 0xFF
    
    printf "  MemManage Priority = 0x%02x\n", $memmanage_pri
    printf "  BusFault Priority = 0x%02x\n", $busfault_pri
    printf "  UsageFault Priority = 0x%02x\n", $usagefault_pri
    
    # SysTick, PendSV, SVCall 우선순위
    set $pendsv_pri = ($shpr3 >> 16) & 0xFF
    set $systick_pri = ($shpr3 >> 24) & 0xFF
    
    printf "  PendSV Priority = 0x%02x\n", $pendsv_pri
    printf "  SysTick Priority = 0x%02x\n", $systick_pri
    
    # PRIMASK, BASEPRI, FAULTMASK
    printf "\nInterrupt Mask Registers:\n"
    printf "  PRIMASK = 0x%08x (IRQ disabled: %d)\n", $primask, $primask
    printf "  BASEPRI = 0x%08x\n", $basepri
    printf "  FAULTMASK = 0x%08x\n", $faultmask
    
    # 요약
    printf "\n=== Configuration Summary ===\n"
    if $mpu_present == 1
        if $mpu_enable == 1
            printf "MPU: Enabled\n"
        else
            printf "MPU: Disabled\n"
        end
    else
        printf "MPU: Not present\n"
    end
    if $primask == 0
        printf "Interrupts: Enabled\n"
    else
        printf "Interrupts: Disabled\n"
    end
    set $systick_enable = ($stcsr >> 0) & 1
    if $systick_enable == 1
        printf "SysTick: Enabled\n"
    else
        printf "SysTick: Disabled\n"
    end
end
document check_hardware_config
Check hardware configuration status.
This function checks:
  1. Clock configuration registers (SysTick clock source, calibration)
  2. Memory protection settings (MPU enable status, regions)
  3. Interrupt priority settings (System handler priorities, mask registers)
[Requires stopped target] - Reads registers from memory-mapped addresses.
[WARNING] NOTE: Clock and MPU configuration are MCU-specific. This function checks common Cortex-M4 system registers.
Note: For detailed MCU-specific registers, refer to your MCU datasheet.
end

# ============================================================================
# Phase 2.3: Pre-RTOS Stack Analysis
# ============================================================================

# Analyze stack in Pre-RTOS environment
define analyze_stack_pre_rtos
    printf "\n=== Pre-RTOS Stack Analysis ===\n"
    
    # 1. MSP만 사용 확인
    printf "\n--- Stack Pointer Selection ---\n"
    set $spsel = ($control >> 1) & 1
    
    if $spsel == 0
        printf "Active Stack: MSP (Main Stack Pointer) [OK]\n"
        set $msp = (unsigned int)$sp
        printf "MSP = 0x%08x\n", $msp
    else
        printf "WARNING: PSP is active, but Pre-RTOS should use MSP only!\n"
        printf "  This may indicate FreeRTOS has started.\n"
        set $msp = (unsigned int)$sp
        printf "PSP = 0x%08x\n", $msp
    end
    
    # 2. 스택 경계 확인 (_estack)
    printf "\n--- Stack Boundary Check ---\n"
    
    # Use configuration variable (set in cm4_config.gs)
    # If CONFIG_ESTACK_ADDR is 0, try to read it
    set $estack_addr = $CONFIG_ESTACK_ADDR
    if $estack_addr == 0
        printf "[WARNING]  CONFIG_ESTACK_ADDR is 0. Attempting to read _estack...\n"
        printf "[WARNING]  If this fails, update cm4_config.gs with your symbol name.\n"
        set $estack_addr = &_estack
        # Update config for next time
        set $CONFIG_ESTACK_ADDR = $estack_addr
    end
    
    if $estack_addr != 0
        printf "Stack end symbol: %s\n", $CONFIG_STACK_END_SYMBOL_NAME
        printf "Stack end address: 0x%08x\n", $estack_addr
        
        # 스택 크기 및 사용량 계산
        printf "\n--- Stack Size and Usage ---\n"
        printf "Stack grows downward (toward lower addresses).\n"
        printf "Current MSP = 0x%08x\n", $msp
        set $stack_used = $estack_addr - $msp
        if $stack_used > 0
            printf "Stack used: %d bytes (0x%x)\n", $stack_used, $stack_used
            printf "Stack remaining: %d bytes (0x%x)\n", $msp - ($estack_addr - 0x2000), $msp - ($estack_addr - 0x2000)
        else
            printf "Warning: SP above stack end - possible corruption\n"
        end
    else
        printf "[WARNING]  Stack end symbol not found.\n"
        printf "[WARNING]  Update cm4_config.gs with your stack end symbol name.\n"
        printf "[WARNING]  Common symbol: _estack\n"
        printf "\n--- Stack Size Estimation ---\n"
        printf "Stack grows downward (toward lower addresses).\n"
        printf "Current MSP = 0x%08x\n", $msp
        printf "Typical stack sizes:\n"
        printf "  - Small: 1-2KB (0x400-0x800 bytes)\n"
        printf "  - Medium: 4-8KB (0x1000-0x2000 bytes)\n"
        printf "  - Large: 16KB+ (0x4000+ bytes)\n"
        printf "Note: Actual stack size depends on your linker script.\n"
    end
    
    # 3. 스택 오버플로우 감지
    printf "\n--- Stack Overflow Detection ---\n"
    
    # 스택 내용 확인 (상위 32 words)
    printf "Stack content analysis (top 32 words from MSP):\n"
    set $stack_addr = $msp
    set $i = 0
    set $max_words = 32
    set $suspicious_count = 0
    
    while $i < $max_words
        set $stack_value = *(uint32_t*)$stack_addr
        
        # 의심스러운 값 체크
        # 1. 0xDEADBEEF, 0xCAFEBABE 등 패턴
        # 2. Flash 범위가 아닌 주소
        # 3. 매우 작은 값 (< 0x1000)
        set $is_suspicious = 0
        
        if $stack_value == 0xDEADBEEF || $stack_value == 0xCAFEBABE
            set $is_suspicious = 1
        else
            if $stack_value < $CONFIG_FLASH_START && $stack_value > 0x1000
                set $is_suspicious = 1
            else
                if $stack_value < 0x1000 && $stack_value > 0
                    set $is_suspicious = 1
                end
            end
        end
        
        if $is_suspicious == 1
            set $suspicious_count = $suspicious_count + 1
            if $i < 8
                # 처음 8개만 상세 출력
                printf "0x%08x:  0x%08x  [WARNING] (suspicious value)\n", $stack_addr, $stack_value
            end
        end
        
        set $stack_addr = $stack_addr + 4
        set $i = $i + 1
    end
    
    if $suspicious_count > 0
        printf "\n[WARNING] WARNING: Found %d suspicious values in stack\n", $suspicious_count
        printf "  This may indicate stack corruption or overflow.\n"
    else
        printf "\n[OK] No obvious signs of stack corruption in analyzed region.\n"
    end
    
    # 스택 사용량 추정 (연속된 0x00 또는 0xFF 패턴 찾기)
    printf "\n--- Stack Usage Pattern ---\n"
    set $stack_addr = $msp
    set $i = 0
    set $zero_count = 0
    set $ff_count = 0
    
    while $i < 16
        set $stack_value = *(uint32_t*)$stack_addr
        if $stack_value == 0x00000000
            set $zero_count = $zero_count + 1
        else
            if $stack_value == 0xFFFFFFFF
                set $ff_count = $ff_count + 1
            end
        end
        set $stack_addr = $stack_addr + 4
        set $i = $i + 1
    end
    
    printf "Uninitialized pattern check (first 16 words):\n"
    printf "  Zero values (0x00000000): %d\n", $zero_count
    printf "  All-ones values (0xFFFFFFFF): %d\n", $ff_count
    if $zero_count > 8 || $ff_count > 8
        printf "  [WARNING] Many uninitialized values - may indicate stack not properly initialized\n"
    else
        printf "  [OK] Stack appears to be in use\n"
    end
    
    # 4. 초기화 함수 호출 스택
    printf "\n--- Initialization Function Call Stack ---\n"
    printf "Call stack (backtrace):\n"
    # backtrace는 스택이 손상된 경우 실패할 수 있지만 계속 진행
    backtrace
    
    # 스택 프레임 정보
    printf "\n--- Stack Frame Information ---\n"
    printf "PC = 0x%08x\n", $pc
    printf "LR = 0x%08x\n", $lr
    printf "SP = 0x%08x (MSP)\n", $sp
    
    # 스택에 저장된 레지스터 확인 (일반적인 스택 프레임)
    # ARM calling convention: R4-R11, LR이 스택에 저장될 수 있음
    printf "\nStack frame analysis (assuming standard ARM calling convention):\n"
    printf "  SP+0:  R4 (if saved)\n"
    printf "  SP+4:  R5 (if saved)\n"
    printf "  SP+8:  R6 (if saved)\n"
    printf "  SP+12: R7 (if saved)\n"
    printf "  SP+16: R8 (if saved)\n"
    printf "  SP+20: R9 (if saved)\n"
    printf "  SP+24: R10 (if saved)\n"
    printf "  SP+28: R11 (if saved)\n"
    printf "  SP+32: LR (return address, if saved)\n"
    
    # 실제 스택 내용 확인 (처음 9 words)
    printf "\nActual stack content (first 9 words, may contain saved registers):\n"
    set $stack_addr = $msp
    set $i = 0
    while $i < 9
        set $stack_value = *(uint32_t*)$stack_addr
        printf "  SP+%d (0x%08x): 0x%08x", $i * 4, $stack_addr, $stack_value
        
        # 주소 범위 해석
        if $stack_value >= $CONFIG_FLASH_START && $stack_value < $CONFIG_FLASH_END
            printf " (Flash address - possible return address)\n"
        else
            if $stack_value >= $CONFIG_SRAM_START && $stack_value < $CONFIG_SRAM_END
                printf " (SRAM address)\n"
            else
                printf "\n"
            end
        end
        
        set $stack_addr = $stack_addr + 4
        set $i = $i + 1
    end
    
    # 요약
    printf "\n=== Stack Analysis Summary ===\n"
    printf "Stack Pointer: MSP = 0x%08x\n", $msp
    printf "Suspicious values: %d\n", $suspicious_count
    if $zero_count > 8 || $ff_count > 8
        printf "Stack usage: Possibly uninitialized\n"
    else
        printf "Stack usage: In use\n"
    end
    printf "\nNext steps:\n"
    printf "  1. Verify stack boundary symbol (_estack) in linker script\n"
    printf "  2. Check for stack overflow if suspicious values found\n"
    printf "  3. Review call stack (backtrace) for initialization sequence\n"
    printf "  4. Verify stack size is sufficient for your application\n"
end
document analyze_stack_pre_rtos
Analyze stack in Pre-RTOS environment.
This function provides comprehensive stack analysis:
  1. MSP usage verification (Pre-RTOS should use MSP only)
  2. Stack boundary check (_estack symbol)
  3. Stack overflow detection (suspicious value patterns)
  4. Initialization function call stack (backtrace)
[Requires stopped target] - Reads registers and memory from the target.
[WARNING] TAILORING: Stack boundary symbol (_estack) may need adjustment for your linker script.
Note: This function is designed for Pre-RTOS analysis. Stack analysis differs for Post-RTOS (task stacks).
end

# ============================================================================
# Phase 3: Post-RTOS Analysis Tools
# ============================================================================
# FreeRTOS execution phase problem analysis
# ============================================================================

# ============================================================================
# 3.1 Task Analysis Tools
# ============================================================================

# Analyze all tasks in the system
define analyze_tasks
    printf "\n=== Task Analysis (All Tasks) ===\n"
    
    # First, check if FreeRTOS is started
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "No tasks available for analysis.\n"
        printf "Use 'analyze_fault_pre_rtos' for Pre-RTOS analysis.\n"
    else
        printf "FreeRTOS is running (Post-RTOS phase).\n"
        printf "Current task TCB: 0x%08x\n", $pxCurrentTCB_value
        printf "\n[WARNING]  NOTE: Task list traversal requires FreeRTOS list structure knowledge.\n"
        printf "[WARNING]  This function provides a simplified analysis approach.\n"
        printf "[WARNING]  For complete task enumeration, use FreeRTOS trace facility or\n"
        printf "    manually traverse pxReadyTasksLists[] and other lists.\n"
        printf "\n"
        
        # Method 1: Analyze current task
        printf "--- Current Task (pxCurrentTCB) ---\n"
        set $current_tcb = $pxCurrentTCB_value
        printf "TCB Address: 0x%08x\n", $current_tcb
        
        # Read TCB fields using configuration offsets
        # pxTopOfStack
        set $pxTopOfStack = *(void**)((char *)$current_tcb + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
        printf "  pxTopOfStack: 0x%08x\n", $pxTopOfStack
        
        # Read priority using configuration offset
        set $uxPriority = *(uint32_t*)((char *)$current_tcb + $CONFIG_TCB_OFFSET_UXPRIORITY)
        printf "  Priority (offset %d): %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY, $uxPriority
        
        # Read task name (NOTE: pcTaskName is an array, not a pointer!)
        printf "  Task Name: "
        if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
            set $task_name_addr = (char *)$current_tcb + $CONFIG_TCB_OFFSET_PCTASKNAME
            printf "\"%s\"\n", $task_name_addr
        else
            printf "Not available (configUSE_TRACE_FACILITY disabled)\n"
        end
        
        # Read pxStack if needed
        if $CONFIG_TCB_OFFSET_PXSTACK != 0
            set $pxStack = *(void**)((char *)$current_tcb + $CONFIG_TCB_OFFSET_PXSTACK)
            printf "  pxStack: 0x%08x\n", $pxStack
        end
        
        # Read pxEndOfStack if needed
        if $CONFIG_TCB_OFFSET_PXENDOFSTACK != 0
            set $pxEndOfStack = *(void**)((char *)$current_tcb + $CONFIG_TCB_OFFSET_PXENDOFSTACK)
            printf "  pxEndOfStack: 0x%08x\n", $pxEndOfStack
        end
        
        
        # Stack information
        printf "\n  Stack Information:\n"
        set $spsel = ($control >> 1) & 1
        if $spsel == 1
            printf "    Active Stack: PSP = 0x%08x\n", $sp
            printf "    Stack Type: Task Stack (PSP)\n"
        else
            printf "    Active Stack: MSP = 0x%08x\n", $sp
            printf "    Stack Type: Interrupt Stack (MSP)\n"
            printf "    Note: Currently in interrupt/exception context\n"
        end
        
        # Method 2: Try to access pxReadyTasksLists
        # [WARNING] TAILORING: pxReadyTasksLists is an array of List_t structures
        # [WARNING] The array size equals configMAX_PRIORITIES (calculated dynamically)
        # [WARNING] This is a simplified approach - full traversal requires list structure knowledge
        printf "\n--- Ready Tasks Lists (pxReadyTasksLists) ---\n"
        printf "[WARNING]  NOTE: To traverse all ready tasks, you need to:\n"
        printf "  1. Know pxReadyTasksLists array size (equals configMAX_PRIORITIES)\n"
        printf "  2. Understand List_t and ListItem_t structure layout\n"
        printf "  3. Traverse each priority level's list\n"
        printf "\nTo manually check ready tasks:\n"
        printf "  (gdb) print pxReadyTasksLists[0]  # Priority 0 ready list\n"
        printf "  (gdb) print pxReadyTasksLists[1]  # Priority 1 ready list\n"
        printf "  (gdb) # ... and so on for each priority level\n"
        printf "\nTo check suspended tasks:\n"
        printf "  (gdb) print xSuspendedTaskList\n"
        printf "\nTo check delayed tasks:\n"
        printf "  (gdb) print xDelayedTaskList1\n"
        printf "  (gdb) print xDelayedTaskList2\n"
        
        # Summary
        printf "\n=== Task Analysis Summary ===\n"
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        printf "Stack Pointer: 0x%08x\n", $sp
        printf "\nFor detailed task information, use:\n"
        printf "  show_task_info <TCB_address>  - Show detailed info for specific task\n"
        printf "  check_task_stacks              - Check all task stacks for overflow\n"
        printf "\n[WARNING]  TAILORING REQUIRED:\n"
        printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
        printf "  - List structure layout (for full task enumeration)\n"
        printf "  - Use 'ptype /o tskTCB' and 'ptype /o List_t' to find exact offsets\n"
    end
end
document analyze_tasks
Analyze all tasks in the system (Post-RTOS only).
This function provides an overview of all tasks:
  - Current task information
  - Task list structure guidance
  - Stack information
[Requires stopped target] - Reads pxCurrentTCB and TCB structure.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - List structure layout for full task enumeration
  - Use 'ptype /o tskTCB' to find exact offsets
Note: Full task enumeration requires understanding FreeRTOS list structure.
For complete analysis, use FreeRTOS trace facility or manually traverse lists.
end

# Show all tasks in table format (Simple/Rich options)
define show_tasks
    # Parse options
    # Usage: show_tasks [simple|rich]
    #   simple - Simple table with basic info (default): TID, Task Name, State, Priority
    #   rich   - Rich table with additional info: TID, Task Name, State, Priority, STACK_USED/STACK_SIZE, PC, SP, runtime
    # CRITICAL PERFORMANCE FIX: Eliminate all strcmp and strlen calls completely
    # This eliminates all string function calls, which were identified as the main performance bottleneck
    # Strategy: Use simple heuristic - if argument exists and length is 4 (via eval strlen), assume "rich"
    # Otherwise default to "simple". This avoids strcmp completely.
    # Note: strlen is called only once at function start (outside loops), so impact is minimal
    # But to be safe, we'll use a simpler approach: check if arg0 exists, then use eval with strlen
    # Actually, the simplest: Remove all validation and use a flag-based approach
    # User can explicitly set mode by providing "rich" as argument
    # We'll use eval to get length, then compare (strlen is faster than strcmp and called only once)
    set $is_rich_mode = 0
    
    if $argc >= 1
        # Use eval to get string length (called only once, outside loops)
        # Length of "rich" = 4, length of "simple" = 6
        # This is much faster than strcmp and only called once at function start
        eval "set $arg_len = strlen(\"$arg0\")"
        if $arg_len == 4
            # Length matches "rich" (4 chars), assume rich mode
            # Note: This heuristic may match other 4-character strings, but avoids strcmp completely
            set $is_rich_mode = 1
        else
            # Length doesn't match "rich", use simple mode (default)
            # Only warn if length is not 6 (length of "simple") to catch obvious typos
            if $arg_len != 6
                printf "[WARNING]  Invalid mode '%s', using 'simple' mode\n", "$arg0"
            end
        end
    end
    
    # Use max_tasks from config
    set $max_tasks = $CONFIG_SHOW_TASKS_MAX_TASKS
    
    printf "\n=== FreeRTOS Task Status Table ===\n"
    
    # Check if FreeRTOS is started
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "No tasks available.\n"
    else
        # Read ulTotalRunTime for runtime percentage calculation (Cortex-Debug Extension 방식)
        # ulTotalRunTime may be a single variable or an array (for multicore systems)
        set $ulTotalRunTime_val = 0
        set $ulTotalRunTime_available = 0
        # Try to read ulTotalRunTime symbol (cached address check)
        set $ulTotalRunTime_addr = 0
        # Use cached address if available, otherwise resolve and cache
        if $CONFIG_ULTOTALRUNTIME_ADDR == 0
            info address ulTotalRunTime
            set $ulTotalRunTime_addr = &ulTotalRunTime
            set $CONFIG_ULTOTALRUNTIME_ADDR = $ulTotalRunTime_addr
        else
            set $ulTotalRunTime_addr = $CONFIG_ULTOTALRUNTIME_ADDR
        end
        if $ulTotalRunTime_addr != 0
            # Try to read as single variable first
            set $ulTotalRunTime_val = *(uint32_t*)$ulTotalRunTime_addr
            # If value is 0, it might be an array - try to sum elements
            if $ulTotalRunTime_val == 0
                # Try to read as array (check first few elements)
                set $total_sum = 0
                set $array_idx = 0
                set $loop_exit = 0
                while $array_idx < 10 && $loop_exit == 0
                    set $element_addr = (char *)$ulTotalRunTime_addr + ($array_idx * 4)
                    set $element_val = *(uint32_t*)$element_addr
                    if $element_val == 0
                        # Found zero element, exit loop (don't add to sum)
                        set $loop_exit = 1
                    else
                        set $total_sum = $total_sum + $element_val
                        set $array_idx = $array_idx + 1
                    end
                end
                if $total_sum > 0
                    set $ulTotalRunTime_val = $total_sum
                end
            end
            if $ulTotalRunTime_val > 0
                set $ulTotalRunTime_available = 1
            end
        end
        
        # Collect all tasks from various lists
        # We'll traverse: pxReadyTasksLists, xDelayedTaskList1/2, xSuspendedTaskList
        
        # Calculate configMAX_PRIORITIES from pxReadyTasksLists array size
        # Since configMAX_PRIORITIES symbol may not be available, we determine
        # the value by calculating the size of pxReadyTasksLists array
        # The array size equals configMAX_PRIORITIES
        set $max_priorities = 5
        set $array_size_found = 0
        
        # Method 1: Try to calculate using sizeof (most reliable if symbol info available)
        set $test_size = 0
        set $test_size = sizeof(pxReadyTasksLists) / sizeof(pxReadyTasksLists[0])
        if $test_size > 0 && $test_size < 256
            set $max_priorities = $test_size
            set $array_size_found = 1
        end
        
        # Method 2: If sizeof doesn't work, try to find array size by checking element addresses
        # We'll check if we can access elements up to a reasonable limit
        if $array_size_found == 0
            set $idx = 1
            set $max_check = 256
            set $prev_addr = &pxReadyTasksLists[0]
            while $idx < $max_check && $array_size_found == 0
                set $curr_addr = &pxReadyTasksLists[$idx]
                # Check if address is valid (not null and reasonable)
                if $curr_addr == 0 || $curr_addr < $prev_addr
                    # Invalid address, we've likely reached the end
                    set $max_priorities = $idx
                    set $array_size_found = 1
                else
                    # Check if address increment matches expected element size
                    set $element_size = $curr_addr - $prev_addr
                    # List_t is typically 8 bytes (uxNumberOfItems + xListEnd)
                    # If increment is unexpected, we might have reached the end
                    if $element_size < 4 || $element_size > 32
                        set $max_priorities = $idx
                        set $array_size_found = 1
                    else
                        set $prev_addr = $curr_addr
                        set $idx = $idx + 1
                    end
                end
            end
            # If we checked all the way to max_check, use that as size
            if $idx >= $max_check && $array_size_found == 0
                set $max_priorities = $max_check
                set $array_size_found = 1
            end
        end
        
        # Task collection variables
        # Note: GDB doesn't support dynamic arrays, so we'll use eval to create dynamic variable names
        set $task_count = 0
        
        # 1. Traverse pxReadyTasksLists
        # FreeRTOS List_t structure:
        #   uxNumberOfItems (uint32_t, offset 0)
        #   xListEnd (ListItem_t, offset 4)
        # FreeRTOS ListItem_t structure:
        #   xItemValue (uint32_t, offset 0)
        #   pxNext (void*, offset 4)
        #   pxPrevious (void*, offset 8)
        #   pvOwner (void*, offset 12) - points to TCB
        #   pxContainer (void*, offset 16)
        # printf "Scanning ready tasks lists...\n"  # Removed for performance
        
        set $priority_idx = 0
        # Remove max_tasks check from outer loop to ensure all priority levels are checked
        # max_tasks limit is checked inside the inner loop for each list item
        while $priority_idx < $max_priorities
            # Get list address
            set $list_addr = &pxReadyTasksLists[$priority_idx]
            if $list_addr != 0
                # Read uxNumberOfItems from List_t (offset 0)
                set $uxNumberOfItems = *(uint32_t*)$list_addr
                # xListEnd is at offset 8 in List_t
                set $xListEnd_addr = (char *)$list_addr + 8
                
                # Check if list is not empty
                if $uxNumberOfItems > 0
                    # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                    set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                    set $list_end_item = $xListEnd_addr
                    
                    # Traverse the list in reverse direction (pxPrevious)
                    # Note: while loop condition already checks $current_item != 0, so no need for separate validation
                    set $thIx = 0
                    set $ready_loop_exit = 0
                    while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $ready_loop_exit == 0
                        # Check max_tasks limit before collecting
                        if $task_count >= $max_tasks
                            # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                            set $ready_loop_exit = 1
                        end
                        if $ready_loop_exit == 0
                            # Get TCB from pvOwner (offset 12 in ListItem_t)
                            set $tcb_ptr = *(void**)((char *)$current_item + 12)
                            # Validate TCB pointer: must be non-zero
                            if $tcb_ptr != 0
                                # Store task info directly (duplicates will be handled later by state priority)
                                eval "set $task_tcb_%d = $tcb_ptr", $task_count
                                eval "set $task_state_%d = 1", $task_count
                                eval "set $task_priority_%d = $priority_idx", $task_count
                                set $task_count = $task_count + 1
                                # Optimization: Removed debug logging for performance
                            end
                            # Move to previous item (pxPrevious is at offset 8)
                            set $prev_item = *(void**)((char *)$current_item + 8)
                            # Check if we've reached the list end (normal termination) or invalid structure
                            if $prev_item == 0 || $prev_item == $list_end_item
                                # Reached list end
                                # Optimization: Removed validation check for performance
                                set $ready_loop_exit = 1
                            else
                                set $current_item = $prev_item
                                set $thIx = $thIx + 1
                            end
                        end
                    end
                end
            end
            set $priority_idx = $priority_idx + 1
        end
        
        # 2. Get current running task
        # Optimization: Skip Ready list check - deduplication phase will handle Running state
        # Add running task directly (deduplication will update state if already in Ready list)
        if $pxCurrentTCB_value != 0
            if $task_count >= $max_tasks
                # printf "[WARNING] Maximum task count reached (%d), skipping Running task\n", $max_tasks  # Removed for performance
            else
                # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                eval "set $task_tcb_%d = $pxCurrentTCB_value", $task_count
                eval "set $task_state_%d = 1", $task_count  # Set as Ready initially, dedup will change to Running
                eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                set $task_count = $task_count + 1
            end
        end
        
        # 3. Try to get tasks from xDelayedTaskList1 and xDelayedTaskList2
        # Process xDelayedTaskList1 (cached address check)
        set $delayed_list1_addr = 0
        if $CONFIG_XDELAYEDTASKLIST1_ADDR == 0
            info address xDelayedTaskList1
            set $delayed_list1_addr = &xDelayedTaskList1
            set $CONFIG_XDELAYEDTASKLIST1_ADDR = $delayed_list1_addr
        else
            set $delayed_list1_addr = $CONFIG_XDELAYEDTASKLIST1_ADDR
        end
        if $delayed_list1_addr != 0
            # Read uxNumberOfItems from List_t (offset 0)
            set $uxNumberOfItems = *(uint32_t*)$delayed_list1_addr
            # xListEnd is at offset 8
            set $xListEnd_addr = (char *)$delayed_list1_addr + 8
            
            # Check if list is not empty
            if $uxNumberOfItems > 0
                # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                set $list_end_item = $xListEnd_addr
                
                # Traverse the list in reverse direction (pxPrevious)
                set $thIx = 0
                set $blocked1_loop_exit = 0
                while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $blocked1_loop_exit == 0
                    # Check max_tasks limit before collecting
                    if $task_count >= $max_tasks
                        # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                        set $blocked1_loop_exit = 1
                    end
                    if $blocked1_loop_exit == 0
                        set $tcb_ptr = *(void**)((char *)$current_item + 12)
                        # Validate TCB pointer: must be non-zero
                        if $tcb_ptr != 0
                            # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                            # Store directly (duplicates handled later)
                            eval "set $task_tcb_%d = $tcb_ptr", $task_count
                            eval "set $task_state_%d = 2", $task_count
                            eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                            set $task_count = $task_count + 1
                        end
                        # Move to previous item (pxPrevious is at offset 8)
                        set $prev_item = *(void**)((char *)$current_item + 8)
                        # Check if we've reached the list end (normal termination) or invalid structure
                        if $prev_item == 0 || $prev_item == $list_end_item
                            # Reached list end
                            # Optimization: Removed validation check for performance
                            set $blocked1_loop_exit = 1
                        else
                            set $current_item = $prev_item
                            set $thIx = $thIx + 1
                        end
                    end
                end
            end
        end
        
        # Process xDelayedTaskList2 (FreeRTOS uses two delayed lists)
        set $delayed_list2_addr = 0
        if $CONFIG_XDELAYEDTASKLIST2_ADDR == 0
            info address xDelayedTaskList2
            set $delayed_list2_addr = &xDelayedTaskList2
            set $CONFIG_XDELAYEDTASKLIST2_ADDR = $delayed_list2_addr
        else
            set $delayed_list2_addr = $CONFIG_XDELAYEDTASKLIST2_ADDR
        end
        if $delayed_list2_addr != 0
            # Read uxNumberOfItems from List_t (offset 0)
            set $uxNumberOfItems = *(uint32_t*)$delayed_list2_addr
            # xListEnd is at offset 8
            set $xListEnd_addr = (char *)$delayed_list2_addr + 8
            
            # Check if list is not empty
            if $uxNumberOfItems > 0
                # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                set $list_end_item = $xListEnd_addr
                
                # Traverse the list in reverse direction (pxPrevious)
                set $thIx = 0
                set $blocked2_loop_exit = 0
                while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $blocked2_loop_exit == 0
                    # Check max_tasks limit before collecting
                    if $task_count >= $max_tasks
                        # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                        set $blocked2_loop_exit = 1
                    end
                    if $blocked2_loop_exit == 0
                        set $tcb_ptr = *(void**)((char *)$current_item + 12)
                        # Validate TCB pointer: must be non-zero
                        if $tcb_ptr != 0
                            # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                            # Store directly (duplicates handled later)
                            eval "set $task_tcb_%d = $tcb_ptr", $task_count
                            eval "set $task_state_%d = 2", $task_count
                            eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                            set $task_count = $task_count + 1
                        end
                        # Move to previous item (pxPrevious is at offset 8)
                        set $prev_item = *(void**)((char *)$current_item + 8)
                        # Check if we've reached the list end (normal termination) or invalid structure
                        if $prev_item == 0 || $prev_item == $list_end_item
                            # Reached list end
                            # Optimization: Removed validation check for performance
                            set $blocked2_loop_exit = 1
                        else
                            set $current_item = $prev_item
                            set $thIx = $thIx + 1
                        end
                    end
                end
            end
        end
        
        # 4. Try to get tasks from xSuspendedTaskList
        set $suspended_list_addr = 0
        if $CONFIG_XSUSPENDEDTASKLIST_ADDR == 0
            info address xSuspendedTaskList
            set $suspended_list_addr = &xSuspendedTaskList
            set $CONFIG_XSUSPENDEDTASKLIST_ADDR = $suspended_list_addr
        else
            set $suspended_list_addr = $CONFIG_XSUSPENDEDTASKLIST_ADDR
        end
        if $suspended_list_addr != 0
            # Read uxNumberOfItems from List_t (offset 0)
            set $uxNumberOfItems = *(uint32_t*)$suspended_list_addr
            # xListEnd is at offset 8
            set $xListEnd_addr = (char *)$suspended_list_addr + 8
            
            # Check if list is not empty
            if $uxNumberOfItems > 0
                # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                set $list_end_item = $xListEnd_addr
                
                # Traverse the list in reverse direction (pxPrevious)
                set $thIx = 0
                set $suspended_loop_exit = 0
                while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $suspended_loop_exit == 0
                    # Check max_tasks limit before collecting
                    if $task_count >= $max_tasks
                        # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                        set $suspended_loop_exit = 1
                    end
                    if $suspended_loop_exit == 0
                        set $tcb_ptr = *(void**)((char *)$current_item + 12)
                        # Validate TCB pointer: must be non-zero
                        if $tcb_ptr != 0
                            # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                            # Store directly (duplicates handled later)
                            eval "set $task_tcb_%d = $tcb_ptr", $task_count
                            eval "set $task_state_%d = 3", $task_count
                            eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                            set $task_count = $task_count + 1
                        end
                        # Move to previous item (pxPrevious is at offset 8)
                        set $prev_item = *(void**)((char *)$current_item + 8)
                        # Check if we've reached the list end (normal termination) or invalid structure
                        if $prev_item == 0 || $prev_item == $list_end_item
                            # Reached list end
                            # Optimization: Removed validation check for performance
                            set $suspended_loop_exit = 1
                        else
                            set $current_item = $prev_item
                            set $thIx = $thIx + 1
                        end
                    end
                end
            end
        end
        
        # 5. Try to get tasks from xPendingReadyList (PENDING state)
        # Process xPendingReadyList (cached address check)
        set $pending_list_addr = 0
        if $CONFIG_XPENDINGREADYLIST_ADDR == 0
            info address xPendingReadyList
            set $pending_list_addr = &xPendingReadyList
            set $CONFIG_XPENDINGREADYLIST_ADDR = $pending_list_addr
        else
            set $pending_list_addr = $CONFIG_XPENDINGREADYLIST_ADDR
        end
        if $pending_list_addr != 0
            # Read uxNumberOfItems from List_t (offset 0)
            set $uxNumberOfItems = *(uint32_t*)$pending_list_addr
            # xListEnd is at offset 8
            set $xListEnd_addr = (char *)$pending_list_addr + 8
            
            # Check if list is not empty
            if $uxNumberOfItems > 0
                # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                set $list_end_item = $xListEnd_addr
                
                # Traverse the list in reverse direction (pxPrevious)
                set $thIx = 0
                set $pending_loop_exit = 0
                while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $pending_loop_exit == 0
                    # Check max_tasks limit before collecting
                    if $task_count >= $max_tasks
                        # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                        set $pending_loop_exit = 1
                    end
                    if $pending_loop_exit == 0
                        set $tcb_ptr = *(void**)((char *)$current_item + 12)
                        # Validate TCB pointer: must be non-zero
                        if $tcb_ptr != 0
                            # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                            # Store directly (duplicates handled later)
                            eval "set $task_tcb_%d = $tcb_ptr", $task_count
                            eval "set $task_state_%d = 4", $task_count
                            eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                            set $task_count = $task_count + 1
                        end
                        # Move to previous item (pxPrevious is at offset 8)
                        set $prev_item = *(void**)((char *)$current_item + 8)
                        # Check if we've reached the list end (normal termination) or invalid structure
                        if $prev_item == 0 || $prev_item == $list_end_item
                            # Reached list end
                            # Optimization: Removed validation check for performance
                            set $pending_loop_exit = 1
                        else
                            set $current_item = $prev_item
                            set $thIx = $thIx + 1
                        end
                    end
                end
            end
        end
        
        # 6. Try to get tasks from xTasksWaitingTermination (TERMINATED state)
        # Process xTasksWaitingTermination (cached address check)
        set $terminated_list_addr = 0
        if $CONFIG_XTASKSWAITINGTERMINATION_ADDR == 0
            info address xTasksWaitingTermination
            set $terminated_list_addr = &xTasksWaitingTermination
            set $CONFIG_XTASKSWAITINGTERMINATION_ADDR = $terminated_list_addr
        else
            set $terminated_list_addr = $CONFIG_XTASKSWAITINGTERMINATION_ADDR
        end
        if $terminated_list_addr != 0
            # Read uxNumberOfItems from List_t (offset 0)
            set $uxNumberOfItems = *(uint32_t*)$terminated_list_addr
            # xListEnd is at offset 8
            set $xListEnd_addr = (char *)$terminated_list_addr + 8
            
            # Check if list is not empty
            if $uxNumberOfItems > 0
                # Get pxPrevious from xListEnd (offset 8 in ListItem_t) for reverse traversal
                set $current_item = *(void**)((char *)$xListEnd_addr + 8)
                set $list_end_item = $xListEnd_addr
                
                # Traverse the list in reverse direction (pxPrevious)
                set $thIx = 0
                set $terminated_loop_exit = 0
                while $thIx < $uxNumberOfItems && $current_item != 0 && $current_item != $list_end_item && $terminated_loop_exit == 0
                    # Check max_tasks limit before collecting
                    if $task_count >= $max_tasks
                        # printf "[WARNING] Maximum task count reached (%d), stopping collection\n", $max_tasks  # Removed for performance
                        set $terminated_loop_exit = 1
                    end
                    if $terminated_loop_exit == 0
                        set $tcb_ptr = *(void**)((char *)$current_item + 12)
                        # Validate TCB pointer: must be non-zero
                        if $tcb_ptr != 0
                            # Optimization: Skip priority read in collection phase (will be read in extraction phase)
                            # Store directly (duplicates handled later)
                            eval "set $task_tcb_%d = $tcb_ptr", $task_count
                            eval "set $task_state_%d = 5", $task_count
                            eval "set $task_priority_%d = 0", $task_count  # Temporary value, will be read in extraction phase
                            set $task_count = $task_count + 1
                        end
                        # Move to previous item (pxPrevious is at offset 8)
                        set $prev_item = *(void**)((char *)$current_item + 8)
                        # Check if we've reached the list end (normal termination) or invalid structure
                        if $prev_item == 0 || $prev_item == $list_end_item
                            # Reached list end
                            # Optimization: Removed validation check for performance
                            set $terminated_loop_exit = 1
                        else
                            set $current_item = $prev_item
                            set $thIx = $thIx + 1
                        end
                    end
                end
            end
        end
        
        # Deduplicate tasks: update states to highest priority, mark duplicates for skipping
        # State priority: Running(0) > Ready(1) > Blocked(2) > Suspended(3) > Pending(4) > Terminated(5)
        # Optimized: Mark duplicates instead of removing (avoids expensive array shifts)
        # Optimization: Combined Running state check and duplicate detection in single loop
        set $dedup_idx = 0
        while $dedup_idx < $task_count
            eval "set $tcb_to_check = $task_tcb_%d", $dedup_idx
            eval "set $state_to_check = $task_state_%d", $dedup_idx
            
            # Check if this TCB matches pxCurrentTCB and set to Running state (highest priority)
            if $pxCurrentTCB_value != 0 && $tcb_to_check == $pxCurrentTCB_value
                eval "set $task_state_%d = 0", $dedup_idx
                set $state_to_check = 0
            end
            
            # Now check for duplicates and update state to highest priority
            # Early exit: if already Running (highest priority), skip duplicate check
            if $state_to_check != 0
                set $check_idx = $dedup_idx + 1
                # Check for duplicates and update state to highest priority
                while $check_idx < $task_count
                    eval "set $tcb_compare = $task_tcb_%d", $check_idx
                    if $tcb_to_check == $tcb_compare
                        # Found duplicate - update to highest priority state (lower number)
                        eval "set $state_compare = $task_state_%d", $check_idx
                        if $state_to_check > $state_compare
                            # Current has lower priority, update to better state
                            eval "set $task_state_%d = $state_compare", $dedup_idx
                            set $state_to_check = $state_compare
                            # Early exit: if updated to Running, no need to check more duplicates
                            if $state_compare == 0
                                set $check_idx = $task_count
                            end
                        end
                        # Mark duplicate for skipping (set TCB to 0 as marker)
                        eval "set $task_tcb_%d = 0", $check_idx
                    end
                    set $check_idx = $check_idx + 1
                end
            end
            set $dedup_idx = $dedup_idx + 1
        end
        
        # Sort tasks by TCB address - REMOVED for performance optimization
        # Sorting is not essential for functionality and consumes significant time (O(N²) with many eval calls)
        # Tasks will be displayed in collection order, which is still meaningful
        # If sorting is required, it can be done externally or as a post-processing step
        
        # Now extract information from each TCB and store for printing
        # Optimization: Check TCB first to skip marked duplicates early (avoids unnecessary eval calls)
        set $idx = 0
        while $idx < $task_count
            eval "set $tcb = $task_tcb_%d", $idx
            
            # Early skip: if TCB is 0 (marked duplicate), skip all processing
            if $tcb == 0
                # Skip marked duplicate, no need to read other fields
                set $idx = $idx + 1
            else
                # Valid TCB - proceed with information extraction
                eval "set $state = $task_state_%d", $idx
                eval "set $priority = $task_priority_%d", $idx
                
                # TCB is already validated (not 0), proceed with information extraction
                # Optimization: State is already correctly set from collection/deduplication phase
                # No need to re-check pxCurrentTCB - deduplication phase handles Running state
                
                # Read priority from TCB only for non-Ready tasks (optimization)
                # Ready tasks already have correct priority from collection phase (list index)
                # For Blocked/Suspended/Pending/Terminated tasks, we need to read from TCB
                # Optimization: Skip priority re-read for Ready tasks to save memory access time
                if $state != 1
                    # Not a Ready task - read priority from TCB
                    set $tcb_priority = *(uint32_t*)((char *)$tcb + $CONFIG_TCB_OFFSET_UXPRIORITY)
                    # Validate priority value (should be 0 to configMAX_PRIORITIES-1, typically 0-55)
                    # Also check if the value looks like a memory address (too large)
                    if $tcb_priority < 256 && $tcb_priority < $max_priorities
                        set $priority = $tcb_priority
                        eval "set $task_priority_%d = $priority", $idx
                    end
                    # Note: uxBasePriority reading removed for performance (not currently used)
                else
                    # Ready task - priority already set correctly from collection phase
                    # No need to re-read from TCB (optimization)
                end
                
                # Read task name
                # NOTE: pcTaskName is an array (char pcTaskName[16]), NOT a pointer!
                # So we use the address directly: TCB + offset
                set $task_name_addr = 0
                if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
                    # pcTaskName is an array at offset CONFIG_TCB_OFFSET_PCTASKNAME
                    set $task_name_addr = (char *)$tcb + $CONFIG_TCB_OFFSET_PCTASKNAME
                end
                eval "set $task_name_addr_%d = $task_name_addr", $idx
                
                # Read stack information (only for rich mode - optimization)
                # Cortex-Debug Extension 방식: pxStack (start), pxTopOfStack (top), pxEndOfStack (end) 사용
                # 스택 방향 자동 감지 및 정확한 계산
                set $stack_size = 0
                set $stack_used = 0
                set $stack_sp = 0
                set $pxTopOfStack = 0
                set $pxStack = 0
                set $pxEndOfStack = 0
                
                # Only read stack information in rich mode (performance optimization)
                # Use numeric flag instead of strcmp (already computed at function start)
                if $is_rich_mode == 1
                    # Read pxTopOfStack (current stack pointer)
                    # If CONFIG_TCB_OFFSET_PXTOP_OF_STACK is 0, pxTopOfStack is at offset 0
                    if $CONFIG_TCB_OFFSET_PXTOP_OF_STACK != 0
                        set $pxTopOfStack = *(void**)((char *)$tcb + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
                    else
                        # pxTopOfStack is typically the first field in TCB (offset 0)
                        set $pxTopOfStack = *(void**)$tcb
                    end
                    
                    # Read pxStack (stack start/base address)
                    if $CONFIG_TCB_OFFSET_PXSTACK != 0
                        set $pxStack = *(void**)((char *)$tcb + $CONFIG_TCB_OFFSET_PXSTACK)
                    end
                    
                    # Read pxEndOfStack (stack end address)
                    if $CONFIG_TCB_OFFSET_PXENDOFSTACK != 0
                        set $pxEndOfStack = *(void**)((char *)$tcb + $CONFIG_TCB_OFFSET_PXENDOFSTACK)
                    end
                    
                    # Always set stack_sp to pxTopOfStack if valid (for rich mode display)
                    if $pxTopOfStack != 0
                        set $stack_sp = (unsigned int)$pxTopOfStack
                    end
                end
                
                # Calculate stack information using Cortex-Debug Extension 방식 (only for rich mode)
                # Use numeric flag instead of strcmp (already computed at function start)
                if $is_rich_mode == 1 && $pxStack != 0 && $pxTopOfStack != 0
                    set $stack_start = (unsigned int)$pxStack
                    set $stack_top = (unsigned int)$pxTopOfStack
                    
                    # Detect stack direction: negative increment means downward (Cortex-M typical)
                    # stackIncrements < 0: downward (high to low), stackIncrements >= 0: upward (low to high)
                    set $stack_increments = -1
                    if $stack_start < $stack_top
                        # Stack grows upward (unusual for Cortex-M, but possible)
                        set $stack_increments = 1
                    end
                    
                    # Calculate stack size and used space
                    if $pxEndOfStack != 0
                        # Use pxEndOfStack for accurate stack size calculation
                        set $stack_end = (unsigned int)$pxEndOfStack
                        # stackSize = abs(stackStart - stackEnd)
                        if $stack_start > $stack_end
                            set $stack_size = $stack_start - $stack_end
                        else
                            set $stack_size = $stack_end - $stack_start
                        end
                        
                        # Validate stack size is reasonable (e.g., < 1MB)
                        if $stack_size > 0 && $stack_size < 1048576
                            # stackDelta = abs(stackTop - stackStart)
                            if $stack_top > $stack_start
                                set $stack_delta = $stack_top - $stack_start
                            else
                                set $stack_delta = $stack_start - $stack_top
                            end
                            
                            # Calculate stack used based on direction
                            if $stack_increments < 0
                                # Downward stack: stackUsed = stackSize - stackDelta
                                set $stack_used = $stack_size - $stack_delta
                            else
                                # Upward stack: stackUsed = stackDelta
                                set $stack_used = $stack_delta
                            end
                            
                            # For running task, use current SP if available and valid
                            if $state == 0
                                set $current_sp = (unsigned int)$sp
                                # Validate current SP is within stack bounds
                                if $stack_increments < 0
                                    # Downward stack: end <= SP <= start
                                    if $current_sp >= $stack_end && $current_sp <= $stack_start
                                        if $current_sp > $stack_end
                                            set $stack_used = $stack_start - $current_sp
                                        else
                                            set $stack_used = $stack_size
                                        end
                                        set $stack_sp = $current_sp
                                    end
                                else
                                    # Upward stack: start <= SP <= end
                                    if $current_sp >= $stack_start && $current_sp <= $stack_end
                                        if $current_sp > $stack_start
                                            set $stack_used = $current_sp - $stack_start
                                        else
                                            set $stack_used = 0
                                        end
                                        set $stack_sp = $current_sp
                                    end
                                end
                            end
                        end
                    else
                        # pxEndOfStack not available, use pxStack and pxTopOfStack only
                        # This is fallback mode - less accurate but still useful
                        if $stack_increments < 0
                            # Downward stack: start >= top
                            if $stack_start >= $stack_top
                                set $stack_size = $stack_start - $stack_top
                                set $stack_used = $stack_start - $stack_top
                            end
                        else
                            # Upward stack: start <= top
                            if $stack_start <= $stack_top
                                set $stack_size = $stack_top - $stack_start
                                set $stack_used = $stack_top - $stack_start
                            end
                        end
                    end
                end
                eval "set $task_stack_size_%d = $stack_size", $idx
                eval "set $task_stack_used_%d = $stack_used", $idx
                eval "set $task_sp_%d = $stack_sp", $idx
                
                # Read PC from stack if available (only for rich mode - optimization)
                set $task_pc = 0
                # Use numeric flag instead of strcmp (already computed at function start)
                if $is_rich_mode == 1
                    if $state == 0
                        # Running task - use current PC
                        set $task_pc = (unsigned int)$pc
                    else
                        # Try to read from stack
                        if $pxTopOfStack != 0
                            set $stack_ptr = (unsigned int)$pxTopOfStack
                            # Stacked PC is typically at offset 24 (6 registers: R0-R3, R12, LR, then PC)
                            # Note: $stack_ptr is already validated (non-zero) from $pxTopOfStack check
                            set $stacked_pc = *(uint32_t*)((char *)$stack_ptr + 24)
                            # Validate PC value (should be in Flash range: 0x08000000-0x08200000 or similar)
                            if $stacked_pc >= 0x08000000 && $stacked_pc < 0x08200000
                                set $task_pc = $stacked_pc
                            end
                        end
                    end
                end
                eval "set $task_pc_%d = $task_pc", $idx
                
                # Read runtime statistics (only for rich mode - optimization)
                # Cortex-Debug Extension 방식: ulTotalRunTime 기반 백분율 계산
                set $task_runtime = 0
                set $task_runtime_percent = 0
                # Use numeric flag instead of strcmp (already computed at function start)
                if $is_rich_mode == 1 && $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER != 0
                    set $ulRunTimeCounter = *(uint32_t*)((char *)$tcb + $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER)
                    # Validate runtime value (should be reasonable, e.g., < 2^32)
                    if $ulRunTimeCounter < 4294967296
                        set $task_runtime = $ulRunTimeCounter
                        # Calculate percentage if ulTotalRunTime is available
                        if $ulTotalRunTime_available == 1 && $ulTotalRunTime_val > 0
                            # Calculate percentage: (ulRunTimeCounter / ulTotalRunTime) * 100
                            # Use integer arithmetic to avoid floating point issues
                            # Multiply by 10000 to get basis points (XX.XX% = XXXX basis points)
                            set $task_runtime_percent = ($ulRunTimeCounter * 10000) / $ulTotalRunTime_val
                        end
                    end
                end
                eval "set $task_runtime_%d = $task_runtime", $idx
                eval "set $task_runtime_percent_%d = $task_runtime_percent", $idx
            else
                set $idx = $idx + 1
            end
        end
        
        # Print table header
        # Use numeric flag instead of strcmp (already computed at function start)
        if $is_rich_mode == 0
            printf "\nTID         NAME                STATE        PRI\n"
            printf "----------  ----------------  ---------   ---\n"
        else
            printf "\nTID         NAME              STATE       PRI   STACK(USED/SIZE)   PC         SP         RUNTIME\n"
            printf "----------  ----------------  ---------   ---   --------------------   --------   --------   -------\n"
        end
        
        # Print each task
        # Optimization: Check TCB first to skip marked duplicates early (avoids unnecessary eval calls)
        set $idx = 0
        set $running_count = 0
        set $ready_count = 0
        set $blocked_count = 0
        set $suspended_count = 0
        set $pending_count = 0
        set $terminated_count = 0
        set $displayed_count = 0
        
        while $idx < $task_count
            eval "set $tcb = $task_tcb_%d", $idx
            
            # Early skip: if TCB is 0 (marked duplicate), skip all processing
            if $tcb == 0
                # Skip marked duplicate, no need to read other fields
                set $idx = $idx + 1
            else
                # Valid TCB - proceed with output
                eval "set $state = $task_state_%d", $idx
                eval "set $priority = $task_priority_%d", $idx
                eval "set $name_addr = $task_name_addr_%d", $idx
                eval "set $stack_size = $task_stack_size_%d", $idx
                eval "set $stack_used = $task_stack_used_%d", $idx
                eval "set $stack_sp = $task_sp_%d", $idx
                eval "set $task_pc = $task_pc_%d", $idx
                eval "set $task_runtime = $task_runtime_%d", $idx
                eval "set $task_runtime_percent = $task_runtime_percent_%d", $idx
                
                # TCB is already validated (not 0), proceed with output
                set $displayed_count = $displayed_count + 1
                # State string
                set $state_str = "Unknown"
                if $state == 0
                    set $state_str = "Running"
                    set $running_count = $running_count + 1
                else
                    if $state == 1
                        set $state_str = "Ready"
                        set $ready_count = $ready_count + 1
                    else
                        if $state == 2
                            set $state_str = "Blocked"
                            set $blocked_count = $blocked_count + 1
                        else
                            if $state == 3
                                set $state_str = "Suspended"
                                set $suspended_count = $suspended_count + 1
                            else
                                if $state == 4
                                    set $state_str = "Pending"
                                    set $pending_count = $pending_count + 1
                                else
                                    if $state == 5
                                        set $state_str = "Terminated"
                                        set $terminated_count = $terminated_count + 1
                                    end
                                end
                            end
                        end
                    end
                end
                
                # Prepare task name
                # $name_addr is the pointer to the string, need to use it directly in printf
                set $task_name = "N/A"
                if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1 && $name_addr != 0
                    # Use the pointer directly - printf will dereference it
                    set $task_name = $name_addr
                end
                
                # Print all fields in one line using single printf
                # Use numeric flag instead of strcmp (already computed at function start)
                if $is_rich_mode == 0
                    # Simple mode: TID, NAME, STATE, PRI
                    printf "0x%08x  %-16s  %-9s  %-3d\n", \
                        $tcb, $task_name, $state_str, $priority
                else
                    # Rich mode: TID, NAME, STATE, PRI, STACK_USED/STACK_SIZE, PC, SP, RUNTIME
                    # Format stack info: STACK_USED/STACK_SIZE(STACK_FREE_SIZE(퍼센트))
                    # Format runtime info: 백분율로 표시 (Cortex-Debug Extension 방식)
                    if $stack_size != 0 && $stack_used != 0
                        set $stack_free = $stack_size - $stack_used
                        set $stack_free_percent = ($stack_free * 100) / $stack_size
                        # Use eval to format stack string, then print in one line
                        # Note: In eval, %% becomes %, so %%08x becomes %08x (format specifier)
                        #       and %%%% becomes %% (literal % character)
                        if $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER != 0
                            # Format runtime as percentage if available, otherwise absolute value
                            if $ulTotalRunTime_available == 1 && $ulTotalRunTime_val > 0
                                # Format as "XX.XX%" (using integer arithmetic)
                                set $percent_int = $task_runtime_percent / 100
                                set $percent_frac = $task_runtime_percent % 100
                                # Format with leading zero for fractional part if needed
                                if $percent_frac < 10
                                    printf "0x%08x  %-16s  %-9s  %-3d  %d/%d(%d(%d%%))  0x%08x  0x%08x  %d.0%d%%\n", $tcb, $task_name, $state_str, $priority, $stack_used, $stack_size, $stack_free, $stack_free_percent, $task_pc, $stack_sp, $percent_int, $percent_frac
                                else
                                    printf "0x%08x  %-16s  %-9s  %-3d  %d/%d(%d(%d%%))  0x%08x  0x%08x  %d.%d%%\n", $tcb, $task_name, $state_str, $priority, $stack_used, $stack_size, $stack_free, $stack_free_percent, $task_pc, $stack_sp, $percent_int, $percent_frac
                                end
                            else
                                # Fallback: display absolute value
                                printf "0x%08x  %-16s  %-9s  %-3d  %d/%d(%d(%d%%))  0x%08x  0x%08x  %d\n", $tcb, $task_name, $state_str, $priority, $stack_used, $stack_size, $stack_free, $stack_free_percent, $task_pc, $stack_sp, $task_runtime
                            end
                        else
                            printf "0x%08x  %-16s  %-9s  %-3d  %d/%d(%d(%d%%))  0x%08x  0x%08x  N/A\n", $tcb, $task_name, $state_str, $priority, $stack_used, $stack_size, $stack_free, $stack_free_percent, $task_pc, $stack_sp
                        end
                    else
                        if $stack_size != 0
                            if $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER != 0
                                # Format runtime as percentage if available, otherwise absolute value
                                if $ulTotalRunTime_available == 1 && $ulTotalRunTime_val > 0
                                    set $percent_int = $task_runtime_percent / 100
                                    set $percent_frac = $task_runtime_percent % 100
                                    if $percent_frac < 10
                                        printf "0x%08x  %-16s  %-9s  %-3d  %d bytes  0x%08x  0x%08x  %d.0%d%%\n", $tcb, $task_name, $state_str, $priority, $stack_size, $task_pc, $stack_sp, $percent_int, $percent_frac
                                    else
                                        printf "0x%08x  %-16s  %-9s  %-3d  %d bytes  0x%08x  0x%08x  %d.%d%%\n", $tcb, $task_name, $state_str, $priority, $stack_size, $task_pc, $stack_sp, $percent_int, $percent_frac
                                    end
                                else
                                    printf "0x%08x  %-16s  %-9s  %-3d  %d bytes  0x%08x  0x%08x  %d\n", $tcb, $task_name, $state_str, $priority, $stack_size, $task_pc, $stack_sp, $task_runtime
                                end
                            else
                                printf "0x%08x  %-16s  %-9s  %-3d  %d bytes  0x%08x  0x%08x  N/A\n", $tcb, $task_name, $state_str, $priority, $stack_size, $task_pc, $stack_sp
                            end
                        else
                            if $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER != 0
                                # Format runtime as percentage if available, otherwise absolute value
                                if $ulTotalRunTime_available == 1 && $ulTotalRunTime_val > 0
                                    set $percent_int = $task_runtime_percent / 100
                                    set $percent_frac = $task_runtime_percent % 100
                                    if $percent_frac < 10
                                        printf "0x%08x  %-16s  %-9s  %-3d  N/A  0x%08x  0x%08x  %d.0%d%%\n", \
                                            $tcb, $task_name, $state_str, $priority, $task_pc, $stack_sp, $percent_int, $percent_frac
                                    else
                                        printf "0x%08x  %-16s  %-9s  %-3d  N/A  0x%08x  0x%08x  %d.%d%%\n", \
                                            $tcb, $task_name, $state_str, $priority, $task_pc, $stack_sp, $percent_int, $percent_frac
                                    end
                                else
                                    printf "0x%08x  %-16s  %-9s  %-3d  N/A  0x%08x  0x%08x  %d\n", \
                                        $tcb, $task_name, $state_str, $priority, $task_pc, $stack_sp, $task_runtime
                                end
                            else
                                printf "0x%08x  %-16s  %-9s  %-3d  N/A  0x%08x  0x%08x  N/A\n", \
                                    $tcb, $task_name, $state_str, $priority, $task_pc, $stack_sp
                            end
                        end
                    end
                end
                # TCB was valid, increment index
                set $idx = $idx + 1
            end
        end
        
        # Summary (use displayed_count instead of task_count to exclude marked duplicates)
        printf "\nSummary: %d tasks total | %d Running | %d Ready | %d Blocked | %d Suspended", \
            $displayed_count, $running_count, $ready_count, $blocked_count, $suspended_count
        if $pending_count > 0 || $terminated_count > 0
            printf " | %d Pending | %d Terminated\n", $pending_count, $terminated_count
        else
            printf "\n"
        end
        
        # Use numeric flag instead of strcmp (already computed at function start)
        if $is_rich_mode == 0
            printf "\nUse 'show_tasks rich' for detailed information (PC, SP, etc.)\n"
        end
    end
end
document show_tasks
Show all FreeRTOS tasks in table format.
Usage: show_tasks [simple|rich]
  simple      - Simple table with basic info (default): TID, Task Name, State, Priority
  rich        - Rich table with additional info: TID, Task Name, State, Priority, STACK_USED/STACK_SIZE, PC, SP, runtime
  
Examples:
  show_tasks                          # Simple mode (default)
  show_tasks simple                   # Simple mode: TID, Name, State, Priority
  show_tasks rich                     # Rich mode: includes STACK_USED/STACK_SIZE, PC, SP, runtime
  
[Can be used while running or stopped] - Reads memory directly.
Note: Traverses FreeRTOS task lists (pxReadyTasksLists, xDelayedTaskList, xSuspendedTaskList).
Maximum number of tasks is limited by $CONFIG_SHOW_TASKS_MAX_TASKS (default: 200).
end

# Show detailed information for a specific task
define show_task_info
    if $argc == 0
        printf "Usage: show_task_info <TCB_address>\n"
        printf "  TCB_address: Address of the task's TCB structure\n"
        printf "\nExample:\n"
        printf "  show_task_info 0x20001000\n"
        printf "  show_task_info $pxCurrentTCB_value\n"
    else
        printf "\n=== Task Information (Detailed) ===\n"
        
        set $tcb_addr = $arg0
        printf "TCB Address: 0x%08x\n", $tcb_addr
        
        # Validate TCB address
        if $tcb_addr == 0
            printf "Error: Invalid TCB address (NULL)\n"
        else
            # Read TCB structure using configuration offsets
            printf "\n--- TCB Structure Fields ---\n"
            printf "\n"
            
            # pxTopOfStack
            set $pxTopOfStack = *(void**)((char *)$tcb_addr + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
            printf "pxTopOfStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXTOP_OF_STACK, $pxTopOfStack
            
            # xStateListItem (using configuration offset)
            # ListItem_t structure: xItemValue, pxNext, pxPrevious, pvOwner, pxContainer
            printf "\n--- State List Item (xStateListItem) ---\n"
            set $xStateListItem_addr = (char *)$tcb_addr + $CONFIG_TCB_OFFSET_XSTATELISTITEM
            printf "xStateListItem address: 0x%08x\n", $xStateListItem_addr
            # xItemValue (offset 0 in ListItem_t)
            set $xItemValue = *(uint32_t*)$xStateListItem_addr
            printf "  xItemValue: 0x%08x (%d)\n", $xItemValue, $xItemValue
            # pxNext (offset 4 in ListItem_t)
            set $pxNext = *(void**)((char *)$xStateListItem_addr + 4)
            printf "  pxNext: 0x%08x\n", $pxNext
            # pxPrevious (offset 8 in ListItem_t)
            set $pxPrevious = *(void**)((char *)$xStateListItem_addr + 8)
            printf "  pxPrevious: 0x%08x\n", $pxPrevious
            # pvOwner (offset 12 in ListItem_t) - should point back to TCB
            set $pvOwner = *(void**)((char *)$xStateListItem_addr + 12)
            printf "  pvOwner: 0x%08x (should be TCB address)\n", $pvOwner
            if $pvOwner == $tcb_addr
                printf "  [OK] pvOwner correctly points to TCB\n"
            else
                printf "  [WARNING]  pvOwner mismatch - may indicate structure corruption\n"
            end
            
            # Read priority using configuration offset
            printf "\n--- Task Priority ---\n"
            set $uxPriority = *(uint32_t*)((char *)$tcb_addr + $CONFIG_TCB_OFFSET_UXPRIORITY)
            printf "Priority (offset %d): %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY, $uxPriority
            
            # Read pxStack using configuration offset
            printf "\n--- Stack Information ---\n"
            if $CONFIG_TCB_OFFSET_PXSTACK != 0
                set $pxStack = *(void**)((char *)$tcb_addr + $CONFIG_TCB_OFFSET_PXSTACK)
                printf "pxStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXSTACK, $pxStack
                printf "pxTopOfStack: 0x%08x\n", $pxTopOfStack
                
                # Calculate stack usage (if pxStack is available)
                if $pxStack != 0
                    set $stack_base = $pxStack
                    set $stack_top = $pxTopOfStack
                    if $stack_base > $stack_top
                        set $stack_used = $stack_base - $stack_top
                        printf "Stack Base: 0x%08x\n", $stack_base
                        printf "Stack Top (current): 0x%08x\n", $stack_top
                        printf "Stack Used: %d bytes\n", $stack_used
                    end
                end
            end
            
            # Read pxEndOfStack if available
            if $CONFIG_TCB_OFFSET_PXENDOFSTACK != 0
                set $pxEndOfStack = *(void**)((char *)$tcb_addr + $CONFIG_TCB_OFFSET_PXENDOFSTACK)
                printf "pxEndOfStack (offset %d): 0x%08x\n", $CONFIG_TCB_OFFSET_PXENDOFSTACK, $pxEndOfStack
            end
            
            # Task name (NOTE: pcTaskName is an array, not a pointer!)
            printf "\n--- Task Name ---\n"
            if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
                set $task_name_addr = $tcb_addr + $CONFIG_TCB_OFFSET_PCTASKNAME
                printf "Task Name (offset %d): \"%s\"\n", $CONFIG_TCB_OFFSET_PCTASKNAME, $task_name_addr
            else
                printf "Task Name: Not available (configUSE_TRACE_FACILITY disabled)\n"
            end
            
            # Check if task is waiting on an event
            printf "\n--- Event Information ---\n"
            printf "[WARNING]  To check if task is waiting on an event:\n"
            printf "  - Check xEventListItem (offset 20 in TCB)\n"
            printf "  - Check pxContainer field in xEventListItem\n"
            printf "  - If pxContainer is non-NULL, task is waiting on that event\n"
            
            # Summary
            printf "\n=== Task Information Summary ===\n"
            printf "TCB Address: 0x%08x\n", $tcb_addr
            printf "Stack Top: 0x%08x\n", $pxTopOfStack
            printf "Priority: %d\n", $uxPriority
            if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
                set $task_name_addr = $tcb_addr + $CONFIG_TCB_OFFSET_PCTASKNAME
                printf "Task Name: \"%s\"\n", $task_name_addr
            end
        end
    end
end
document show_task_info
Show detailed information for a specific task.
Usage: show_task_info <TCB_address>
  TCB_address: Address of the task's TCB structure
[Requires stopped target] - Reads TCB structure from memory.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - Use 'ptype /o tskTCB' to find exact offsets
Example:
  show_task_info 0x20001000
  show_task_info $pxCurrentTCB_value
end

# Check all task stacks for overflow
define check_task_stacks
    printf "\n=== Task Stack Overflow Check ===\n"
    
    # First, check if FreeRTOS is started
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "No tasks available for stack check.\n"
        printf "Use 'analyze_stack_pre_rtos' for Pre-RTOS stack analysis.\n"
    else
        printf "FreeRTOS is running (Post-RTOS phase).\n"
        printf "\n[WARNING]  NOTE: Complete stack check requires traversing all tasks.\n"
        printf "[WARNING]  This function provides a simplified check for current task.\n"
        printf "[WARNING]  For all tasks, you need to traverse task lists manually.\n"
        printf "\n"
        
        # Check current task stack
        printf "--- Current Task Stack Check ---\n"
        set $current_tcb = $pxCurrentTCB_value
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        
        # Read TCB fields using configuration offsets
        set $pxTopOfStack = *(void**)($current_tcb + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
        
        set $stack_base = 0
        set $stack_top = $pxTopOfStack
        
        # Read pxStack using configuration offset
        if $CONFIG_TCB_OFFSET_PXSTACK != 0
            set $pxStack = *(void**)($current_tcb + $CONFIG_TCB_OFFSET_PXSTACK)
            if $pxStack != 0
                set $stack_base = $pxStack
            end
        end
        
        if $stack_base == 0
            printf "[WARNING]  Could not determine stack base address.\n"
            printf "[WARNING]  Verify TCB structure offsets for your FreeRTOS version.\n"
            printf "[WARNING]  Use 'ptype /o tskTCB' to find pxStack offset.\n"
        else
            printf "Stack Base: 0x%08x\n", $stack_base
            printf "Stack Top (current): 0x%08x\n", $stack_top
            
            if $stack_base > $stack_top
                set $stack_used = $stack_base - $stack_top
                set $stack_size = $stack_base - $stack_top
                printf "Stack Used: %d bytes\n", $stack_used
                
                # Check for stack markers (if configCHECK_FOR_STACK_OVERFLOW is enabled)
                # FreeRTOS stack overflow detection uses markers at stack boundaries
                # Typical marker value: 0xA5A5A5A5 or configSTACK_FILL_BYTE pattern
                printf "\n--- Stack Marker Check ---\n"
                printf "[WARNING]  Stack markers require configCHECK_FOR_STACK_OVERFLOW to be enabled.\n"
                printf "[WARNING]  FreeRTOS fills stack with markers (typically 0xA5A5A5A5).\n"
                printf "[WARNING]  If markers are overwritten, stack overflow has occurred.\n"
                printf "\nChecking stack boundaries for marker patterns...\n"
                
                # Check bottom of stack (should have markers if overflow detection enabled)
                # Stack grows downward, so bottom is at higher address
                set $stack_bottom = $stack_base
                set $marker_check_addr = $stack_bottom
                set $marker_found = 0
                set $marker_count = 0
                set $i = 0
                
                # Check first 16 words for marker pattern
                while $i < 16
                    set $stack_value = *(uint32_t*)$marker_check_addr
                    # Common marker values: 0xA5A5A5A5, 0xDEADBEEF, or configSTACK_FILL_BYTE
                    if $stack_value == 0xA5A5A5A5
                        set $marker_found = 1
                        set $marker_count = $marker_count + 1
                    end
                    set $marker_check_addr = $marker_check_addr - 4
                    set $i = $i + 1
                end
                
                if $marker_found == 1
                    printf "  Stack markers found: %d markers in first 16 words\n", $marker_count
                    if $marker_count < 8
                        printf "  [WARNING]  WARNING: Few markers found - stack may be heavily used\n"
                    else
                        printf "  [OK] Stack markers intact\n"
                    end
                else
                    printf "  [WARNING]  No stack markers found (0xA5A5A5A5 pattern)\n"
                    printf "  [WARNING]  This may indicate:\n"
                    printf "     - configCHECK_FOR_STACK_OVERFLOW is disabled\n"
                    printf "     - Stack has been heavily used\n"
                    printf "     - Different marker pattern is used\n"
                end
                
                # Check for suspicious values (0xDEADBEEF, etc.)
                printf "\n--- Suspicious Value Check ---\n"
                set $suspicious_count = 0
                set $check_addr = $stack_top
                set $i = 0
                while $i < 32
                    set $stack_value = *(uint32_t*)$check_addr
                    if $stack_value == 0xDEADBEEF
                        set $suspicious_count = $suspicious_count + 1
                    end
                    set $check_addr = $check_addr + 4
                    set $i = $i + 1
                end
                
                if $suspicious_count > 0
                    printf "  [WARNING]  WARNING: Found %d suspicious values (0xDEADBEEF)\n", $suspicious_count
                    printf "  [WARNING]  This may indicate stack corruption or uninitialized memory\n"
                else
                    printf "  [OK] No obvious suspicious values found\n"
                end
                
                # Stack usage percentage (rough estimate)
                # Note: Actual stack size depends on task creation parameters
                printf "\n--- Stack Usage Estimate ---\n"
                printf "Stack Used: %d bytes\n", $stack_used
                printf "[WARNING]  Note: Actual stack size is set at task creation.\n"
                printf "[WARNING]  To get exact stack size, check task creation code or TCB structure.\n"
                printf "[WARNING]  Use 'show_task_info <TCB_address>' for more details.\n"
            else
                printf "[WARNING]  WARNING: Stack base <= stack top (unusual)\n"
                printf "[WARNING]  This may indicate:\n"
                printf "     - Stack corruption\n"
                printf "     - Incorrect TCB structure offsets\n"
                printf "     - Stack overflow has occurred\n"
            end
        end
        
        # Summary
        printf "\n=== Stack Check Summary ===\n"
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        if $stack_base != 0
            printf "Stack Base: 0x%08x\n", $stack_base
            printf "Stack Top: 0x%08x\n", $stack_top
        end
        printf "\n[WARNING]  For all tasks, you need to:\n"
        printf "  1. Traverse pxReadyTasksLists[] for ready tasks\n"
        printf "  2. Check xSuspendedTaskList for suspended tasks\n"
        printf "  3. Check xDelayedTaskList1/2 for delayed tasks\n"
        printf "  4. Call 'check_task_stacks' or 'show_task_info' for each task\n"
        printf "\n[WARNING]  TAILORING REQUIRED:\n"
        printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
        printf "  - Stack marker pattern (depends on FreeRTOS configuration)\n"
        printf "  - Use 'ptype /o tskTCB' to find exact offsets\n"
    end
end
document check_task_stacks
Check all task stacks for overflow (Post-RTOS only).
This function checks:
  - Current task stack usage
  - Stack marker integrity (if configCHECK_FOR_STACK_OVERFLOW enabled)
  - Suspicious value patterns
[Requires stopped target] - Reads TCB structure and stack memory.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - Stack marker pattern depends on FreeRTOS configuration
  - Use 'ptype /o tskTCB' to find exact offsets
Note: Complete check requires traversing all task lists.
This function provides a simplified check for current task.
end

# ============================================================================
# 3.2 Post-RTOS Fault Analysis
# ============================================================================

# Analyze fault in Post-RTOS environment
define analyze_fault_post_rtos
    printf "\n=== Post-RTOS Fault Analysis ===\n"
    
    # 1. FreeRTOS 시작 여부 확인
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "Use 'analyze_fault_pre_rtos' for Pre-RTOS fault analysis.\n"
    else
        printf "FreeRTOS is running (Post-RTOS phase).\n"
        printf "Current task TCB: 0x%08x\n", $pxCurrentTCB_value
        printf "\n"
        
        # 2. 현재 컨텍스트 확인 (Task vs Interrupt) - detect_context 함수 재사용
        printf "--- Current Context Detection ---\n"
        # Note: detect_context will print its own output, but this ensures code reuse
        detect_context
        # $is_handler_mode, $active_stack_type, $rtos_phase variables are set by detect_context
        # Also get ISR number for fault information
        # IPSR is bits [8:0] of xPSR register
        set $ipsr = $xpsr & 0x1FF
        set $isr_number = $ipsr
        
        # 3. 현재 태스크 식별
        printf "\n--- Current Task Identification ---\n"
        set $current_tcb = $pxCurrentTCB_value
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        
        # TCB에서 태스크 정보 읽기
        # Read TCB fields using configuration offsets
        set $pxTopOfStack = *(void**)($current_tcb + $CONFIG_TCB_OFFSET_PXTOP_OF_STACK)
        set $uxPriority = *(uint32_t*)($current_tcb + $CONFIG_TCB_OFFSET_UXPRIORITY)
        
        # Read task name (NOTE: pcTaskName is an array, not a pointer!)
        set $task_name_addr = 0
        if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
            set $task_name_addr = $current_tcb + $CONFIG_TCB_OFFSET_PCTASKNAME
        end
        
        printf "Task Stack Top: 0x%08x\n", $pxTopOfStack
        printf "Task Priority (offset %d): %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY, $uxPriority
        
        if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1 && $task_name_addr != 0
            printf "Task Name: \"%s\"\n", $task_name_addr
        else
            printf "Task Name: Not available\n"
        end
        
        # 4. 스택 분석 (Task stack vs Interrupt stack)
        printf "\n--- Stack Analysis ---\n"
        
        if $active_stack_type == 1
            # Task stack (PSP)
            printf "Analyzing Task Stack (PSP)...\n"
            set $task_sp = (unsigned int)$sp
            printf "PSP (current SP) = 0x%08x\n", $task_sp
            printf "Task Stack Top (from TCB) = 0x%08x\n", $pxTopOfStack
            
            # 스택 사용량 계산
            if $pxTopOfStack < $task_sp
                set $stack_used = $task_sp - $pxTopOfStack
                printf "Stack Used: %d bytes\n", $stack_used
            else
                printf "[WARNING]  WARNING: Stack top >= current SP (unusual)\n"
            end
            
            # 스택 내용 덤프 (상위 16 words)
            printf "\n--- Task Stack Content (top 16 words from PSP) ---\n"
            printf "Address    Value       (interpreted as address)\n"
            set $stack_addr = $task_sp
            set $i = 0
            while $i < 16
                set $stack_value = *(uint32_t*)$stack_addr
                printf "0x%08x:  0x%08x  ", $stack_addr, $stack_value
        if $stack_value >= $CONFIG_FLASH_START && $stack_value < $CONFIG_FLASH_END
            printf "(Flash: 0x%08x)", $stack_value
        else
            if $stack_value >= $CONFIG_SRAM_START && $stack_value < $CONFIG_SRAM_END
                        printf "(SRAM: 0x%08x)", $stack_value
                    end
                end
                printf "\n"
                set $stack_addr = $stack_addr + 4
                set $i = $i + 1
            end
        else
            # Interrupt stack (MSP)
            printf "Analyzing Interrupt Stack (MSP)...\n"
            set $interrupt_sp = (unsigned int)$sp
            printf "MSP (current SP) = 0x%08x\n", $interrupt_sp
            
            # 인터럽트 스택 내용 덤프
            printf "\n--- Interrupt Stack Content (top 16 words from MSP) ---\n"
            printf "Address    Value       (interpreted as address)\n"
            set $stack_addr = $interrupt_sp
            set $i = 0
            while $i < 16
                set $stack_value = *(uint32_t*)$stack_addr
                printf "0x%08x:  0x%08x  ", $stack_addr, $stack_value
        if $stack_value >= $CONFIG_FLASH_START && $stack_value < $CONFIG_FLASH_END
            printf "(Flash: 0x%08x)", $stack_value
        else
            if $stack_value >= $CONFIG_SRAM_START && $stack_value < $CONFIG_SRAM_END
                        printf "(SRAM: 0x%08x)", $stack_value
                    end
                end
                printf "\n"
                set $stack_addr = $stack_addr + 4
                set $i = $i + 1
            end
            
            # 인터럽트 컨텍스트에서 태스크 스택 확인
            # 인터럽트 진입 시 PSP는 저장되어 있을 수 있음
            printf "\n--- Task Stack (from PSP register) ---\n"
            printf "Note: In interrupt context, PSP may contain task stack pointer.\n"
            printf "      Check PSP register value to see task stack.\n"
        end
        
        # 5. 기본 Fault 정보
        printf "\n--- Fault Information ---\n"
        
        # IPSR에서 Fault 타입 확인
        if $isr_number == 3
            printf "Fault Type: HardFault\n"
        else
            if $isr_number == 4
                printf "Fault Type: MemManage Fault\n"
            else
                if $isr_number == 5
                    printf "Fault Type: BusFault\n"
                else
                    if $isr_number == 6
                        printf "Fault Type: UsageFault\n"
                    else
                        printf "Fault Type: Other Exception (ISR #%d)\n", $isr_number
                    end
                end
            end
        end
        
        # Fault 상태 레지스터 읽기
        if $isr_number >= 3 && $isr_number <= 6
            set $cfsr = *(uint32_t*)0xE000ED28
            printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
            
            if $isr_number == 3
                # HardFault
                set $hfsr = *(uint32_t*)0xE000ED2C
                printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
                if (($hfsr >> 30) & 1) == 1
                    printf "  FORCED = 1 (Forced hard fault)\n"
                    if (($cfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "  MMFAR = 0x%08x\n", $mmfar
                    end
                    if (($cfsr >> 15) & 1) == 1
                        set $bfar = *(uint32_t*)0xE000ED38
                        printf "  BFAR = 0x%08x\n", $bfar
                    end
                end
            else
                if $isr_number == 4
                    # MemManage Fault
                    if (($cfsr >> 7) & 1) == 1
                        set $mmfar = *(uint32_t*)0xE000ED34
                        printf "  MMFAR = 0x%08x\n", $mmfar
                    end
                else
                    if $isr_number == 5
                        # BusFault
                        if (($cfsr >> 15) & 1) == 1
                            set $bfar = *(uint32_t*)0xE000ED38
                            printf "  BFAR = 0x%08x\n", $bfar
                        else
                            printf "  Imprecise fault - BFAR not valid\n"
                        end
                    end
                end
            end
        end
        
        # 6. 다른 태스크 상태 확인
        printf "\n--- Other Tasks Status ---\n"
        printf "[WARNING]  NOTE: To check other tasks, you need to:\n"
        printf "  1. Traverse pxReadyTasksLists[] for ready tasks\n"
        printf "  2. Check xSuspendedTaskList for suspended tasks\n"
        printf "  3. Check xDelayedTaskList1/2 for delayed tasks\n"
        printf "  4. Use 'analyze_tasks' for current task overview\n"
        printf "  5. Use 'show_task_info <TCB_address>' for specific task details\n"
        
        # 7. 스케줄러 상태 확인
        printf "\n--- Scheduler Status ---\n"
        printf "[WARNING]  NOTE: To check scheduler state, use:\n"
        printf "  (gdb) call xTaskGetSchedulerState()\n"
        printf "  Return values: 0=NOT_STARTED, 1=RUNNING, 2=SUSPENDED\n"
        printf "\nCurrent task TCB: 0x%08x\n", $current_tcb
        printf "Scheduler appears to be running (pxCurrentTCB is non-NULL).\n"
        
        # 8. 동기화 객체 상태 확인
        printf "\n--- Synchronization Objects Status ---\n"
        printf "[WARNING]  NOTE: To check synchronization objects, use:\n"
        printf "  - analyze_sync_objects  - Analyze all sync objects\n"
        printf "  - check_queue_integrity  - Check queue integrity\n"
        printf "\nFor current task, check if it's waiting on an event:\n"
        printf "  - Check xEventListItem in TCB (offset 20)\n"
        printf "  - If pxContainer is non-NULL, task is waiting on that event\n"
        
        # 9. Call stack
        printf "\n--- Call Stack (backtrace) ---\n"
        backtrace
        
        # 10. 레지스터 상태
        printf "\n--- Register State ---\n"
        printf "PC = 0x%08x\n", $pc
        printf "LR = 0x%08x\n", $lr
        printf "SP = 0x%08x\n", $sp
        if $active_stack_type == 1
            printf "PSP = 0x%08x (active)\n", $sp
        else
            printf "MSP = 0x%08x (active)\n", $sp
        end
        
        # Summary
        printf "\n=== Post-RTOS Fault Analysis Summary ===\n"
        printf "Fault Type: "
        if $isr_number == 3
            printf "HardFault\n"
        else
            if $isr_number == 4
                printf "MemManage Fault\n"
            else
                if $isr_number == 5
                    printf "BusFault\n"
                else
                    if $isr_number == 6
                        printf "UsageFault\n"
                    else
                        printf "Other Exception (ISR #%d)\n", $isr_number
                    end
                end
            end
        end
        printf "Context: "
        if $is_handler_mode == 1
            printf "Interrupt/Exception Handler\n"
        else
            printf "Task Context\n"
        end
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        printf "Active Stack: "
        if $active_stack_type == 1
            printf "PSP (Task Stack)\n"
        else
            printf "MSP (Interrupt Stack)\n"
        end
        printf "\nNext steps:\n"
        printf "  1. Review fault registers (CFSR, HFSR, MMFAR, BFAR)\n"
        printf "  2. Check task stack for overflow (check_task_stacks)\n"
        printf "  3. Review call stack (backtrace above)\n"
        printf "  4. Check other tasks status (analyze_tasks)\n"
        printf "  5. Check synchronization objects (analyze_sync_objects)\n"
        printf "  6. Check scheduler status (analyze_scheduler)\n"
        printf "\n[WARNING]  TAILORING REQUIRED:\n"
        printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
        printf "  - Use 'ptype /o tskTCB' to find exact offsets\n"
    end
end
document analyze_fault_post_rtos
Analyze fault in Post-RTOS environment (FreeRTOS running).
This function provides comprehensive fault analysis:
  1. Current context detection (Task vs Interrupt)
  2. Current task identification
  3. Stack analysis (Task stack vs Interrupt stack)
  4. Basic fault information
  5. Other tasks status guidance
  6. Scheduler status guidance
  7. Synchronization objects status guidance
[Requires stopped target] - Reads registers, TCB structure, and memory.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - Use 'ptype /o tskTCB' to find exact offsets
Note: This function is designed for Post-RTOS analysis.
For Pre-RTOS analysis, use 'analyze_fault_pre_rtos'.
end

# ============================================================================
# 3.3 Synchronization Objects Analysis
# ============================================================================

# Analyze synchronization objects
define analyze_sync_objects
    printf "\n=== Synchronization Objects Analysis ===\n"
    
    # First, check if FreeRTOS is started
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "No synchronization objects available.\n"
    else
        printf "FreeRTOS is running (Post-RTOS phase).\n"
        printf "\n[WARNING]  NOTE: Synchronization objects analysis requires understanding\n"
        printf "[WARNING]  FreeRTOS internal structures (Queue, Semaphore, Mutex, EventGroup).\n"
        printf "[WARNING]  This function provides guidance and basic checks.\n"
        printf "\n"
        
        # 1. Queue 상태 확인 가이드
        printf "--- Queue Status ---\n"
        printf "[WARNING]  To check queue status, you need to:\n"
        printf "  1. Know the queue handle address\n"
        printf "  2. Understand Queue_t structure layout\n"
        printf "  3. Check queue fields:\n"
        printf "     - uxMessagesWaiting (number of items in queue)\n"
        printf "     - uxLength (queue capacity)\n"
        printf "     - xTasksWaitingToSend (tasks waiting to send)\n"
        printf "     - xTasksWaitingToReceive (tasks waiting to receive)\n"
        printf "\nTo manually check a queue:\n"
        printf "  (gdb) print <queue_handle>\n"
        printf "  (gdb) print ((Queue_t*)<queue_handle>)->uxMessagesWaiting\n"
        printf "  (gdb) print ((Queue_t*)<queue_handle>)->uxLength\n"
        printf "\nTo find queue structure layout:\n"
        printf "  (gdb) ptype /o Queue_t\n"
        
        # 2. Semaphore 상태 확인 가이드
        printf "\n--- Semaphore Status ---\n"
        printf "[WARNING]  NOTE: Semaphores in FreeRTOS are implemented as queues.\n"
        printf "[WARNING]  Binary semaphores: queue with length 1\n"
        printf "[WARNING]  Counting semaphores: queue with length > 1\n"
        printf "\nTo check semaphore:\n"
        printf "  (gdb) print <semaphore_handle>\n"
        printf "  (gdb) print ((Queue_t*)<semaphore_handle>)->uxMessagesWaiting\n"
        printf "  (gdb) print ((Queue_t*)<semaphore_handle>)->uxLength\n"
        
        # 3. Event Group 상태 확인 가이드
        printf "\n--- Event Group Status ---\n"
        printf "[WARNING]  To check event group status, you need to:\n"
        printf "  1. Know the event group handle address\n"
        printf "  2. Understand EventGroup_t structure layout\n"
        printf "  3. Check event group fields:\n"
        printf "     - uxEventBits (current event bits)\n"
        printf "     - xTasksWaitingForBits (tasks waiting for bits)\n"
        printf "\nTo manually check an event group:\n"
        printf "  (gdb) print <event_group_handle>\n"
        printf "  (gdb) print ((EventGroup_t*)<event_group_handle>)->uxEventBits\n"
        printf "\nTo find event group structure layout:\n"
        printf "  (gdb) ptype /o EventGroup_t\n"
        
        # 4. Mutex 상태 확인 가이드
        printf "\n--- Mutex Status ---\n"
        printf "[WARNING]  NOTE: Mutexes in FreeRTOS are implemented as queues with special handling.\n"
        printf "[WARNING]  Mutex structure includes:\n"
        printf "     - Queue structure (base)\n"
        printf "     - uxQueueType (identifies as mutex)\n"
        printf "     - pxMutexHolder (current holder task TCB)\n"
        printf "\nTo check mutex:\n"
        printf "  (gdb) print <mutex_handle>\n"
        printf "  (gdb) print ((Queue_t*)<mutex_handle>)->uxMessagesWaiting\n"
        printf "  (gdb) print ((Queue_t*)<mutex_handle>)->pxMutexHolder\n"
        printf "\n[WARNING]  TAILORING: Mutex structure layout varies by FreeRTOS version.\n"
        printf "[WARNING]  Use 'ptype /o Queue_t' to find exact layout.\n"
        
        # 5. 현재 태스크가 대기 중인 이벤트 확인
        printf "\n--- Current Task Waiting Status ---\n"
        set $current_tcb = $pxCurrentTCB_value
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        
        # xEventListItem 확인 (using configuration offset)
        set $xEventListItem_addr = $current_tcb + $CONFIG_TCB_OFFSET_XEVENTLISTITEM
        printf "xEventListItem address: 0x%08x\n", $xEventListItem_addr
        
        # pxContainer 확인 (offset 16 in ListItem_t, typically)
        # If pxContainer is non-NULL, task is waiting on that event
        set $pxContainer = *(void**)((char *)$xEventListItem_addr + 16)
        printf "pxContainer (offset +16 in xEventListItem): 0x%08x\n", $pxContainer
        
        if $pxContainer == 0
            printf "  Status: Task is NOT waiting on any event\n"
        else
            printf "  Status: Task IS waiting on an event at 0x%08x\n", $pxContainer
            printf "  [WARNING]  To identify event type, check the structure at this address:\n"
            printf "     - If it's a Queue_t structure, task is waiting on queue/semaphore/mutex\n"
            printf "     - If it's an EventGroup_t structure, task is waiting on event group\n"
            printf "     - Use 'ptype /o Queue_t' or 'ptype /o EventGroup_t' to verify\n"
        end
        
        # 6. 손상 여부 검사 가이드
        printf "\n--- Integrity Check Guidance ---\n"
        printf "[WARNING]  To check for corruption in synchronization objects:\n"
        printf "  1. Verify structure pointers are valid (not NULL, not 0xFFFFFFFF)\n"
        printf "  2. Check queue capacity (uxLength) is reasonable (not 0, not huge)\n"
        printf "  3. Check items waiting (uxMessagesWaiting) <= capacity\n"
        printf "  4. Verify waiting task lists are valid (xTasksWaitingToSend/Receive)\n"
        printf "  5. For mutexes, verify pxMutexHolder points to valid TCB\n"
        printf "\nUse 'check_queue_integrity <queue_handle>' for queue-specific checks.\n"
        
        # Summary
        printf "\n=== Synchronization Objects Analysis Summary ===\n"
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        if $pxContainer != 0
            printf "Current Task Status: Waiting on event at 0x%08x\n", $pxContainer
        else
            printf "Current Task Status: Not waiting on any event\n"
        end
        printf "\n[WARNING]  TAILORING REQUIRED:\n"
        printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
        printf "  - Queue_t, EventGroup_t structure layouts\n"
        printf "  - Use 'ptype /o <structure_name>' to find exact offsets\n"
        printf "\nFor detailed queue analysis, use:\n"
        printf "  check_queue_integrity <queue_handle>\n"
    end
end
document analyze_sync_objects
Analyze synchronization objects status (Post-RTOS only).
This function provides:
  - Queue status guidance
  - Semaphore status guidance
  - Event group status guidance
  - Mutex status guidance
  - Current task waiting status
  - Integrity check guidance
[Requires stopped target] - Reads TCB structure.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - Queue_t, EventGroup_t structure layouts
  - Use 'ptype /o <structure_name>' to find exact offsets
Note: This function provides guidance and basic checks.
For complete analysis, manual inspection of structures is required.
end

# Check queue integrity
define check_queue_integrity
    if $argc == 0
        printf "Usage: check_queue_integrity <queue_handle>\n"
        printf "  queue_handle: Address of the queue handle\n"
        printf "\nExample:\n"
        printf "  check_queue_integrity 0x20001000\n"
        printf "  check_queue_integrity $my_queue_handle\n"
    else
        printf "\n=== Queue Integrity Check ===\n"
        
        set $queue_handle = $arg0
        printf "Queue Handle: 0x%08x\n", $queue_handle
        
        # Validate queue handle
        if $queue_handle == 0
            printf "Error: Invalid queue handle (NULL)\n"
        else
            # Check if FreeRTOS is started
            # Use configuration variable (set in cm4_config.gs)
            if $CONFIG_PXCURRENTTCB_ADDR == 0
                set $pxCurrentTCB_addr = &pxCurrentTCB
                set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
            else
                set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
            end
            set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
            
            if $pxCurrentTCB_value == 0
                printf "FreeRTOS is not started (Pre-RTOS phase).\n"
                printf "Queue objects are not available.\n"
            else
                printf "FreeRTOS is running (Post-RTOS phase).\n"
                printf "\n[WARNING]  NOTE: Queue structure layout varies by FreeRTOS version.\n"
                printf "[WARNING]  This function provides a basic integrity check.\n"
                printf "[WARNING]  Use 'ptype /o Queue_t' to find exact structure layout.\n"
                printf "\n"
                
                # Queue_t 구조체의 일반적인 필드 (FreeRTOS v10.x 기준)
                # [WARNING] TAILORING: These offsets are typical but MUST be verified!
                # Typical Queue_t structure (may vary):
                #   - uxLength (queue capacity)
                #   - uxItemSize (item size in bytes)
                #   - uxMessagesWaiting (number of items in queue)
                #   - xTasksWaitingToSend (list of tasks waiting to send)
                #   - xTasksWaitingToReceive (list of tasks waiting to receive)
                
                printf "--- Queue Structure Check ---\n"
                printf "[WARNING]  WARNING: Offsets are typical values - verify for your FreeRTOS version!\n"
                printf "[WARNING]  Use 'ptype /o Queue_t' to find exact offsets.\n"
                printf "\n"
                
                # Try to read common fields (using typical offsets)
                # Note: These offsets are examples and MUST be adjusted for your version!
                
                # uxLength (typical offset: varies by version)
                printf "[WARNING]  To check queue capacity (uxLength):\n"
                printf "  (gdb) print ((Queue_t*)0x%08x)->uxLength\n", $queue_handle
                printf "  Or find offset using: (gdb) ptype /o Queue_t\n"
                
                # uxMessagesWaiting (typical offset: varies by version)
                printf "\n[WARNING]  To check items in queue (uxMessagesWaiting):\n"
                printf "  (gdb) print ((Queue_t*)0x%08x)->uxMessagesWaiting\n", $queue_handle
                printf "  Or find offset using: (gdb) ptype /o Queue_t\n"
                
                # Basic integrity checks
                printf "\n--- Basic Integrity Checks ---\n"
                printf "1. Verify queue handle is not NULL: [OK] (0x%08x)\n", $queue_handle
                printf "2. Verify queue handle is in valid memory range:\n"
                if $queue_handle >= $CONFIG_SRAM_START && $queue_handle < $CONFIG_SRAM_END
                    printf "   [OK] Queue handle is in SRAM range (0x%08x-0x%08x)\n", $CONFIG_SRAM_START, $CONFIG_SRAM_END
                else
                    printf "   [WARNING]  Queue handle is outside typical SRAM range\n"
                end
                
                # Check for common corruption patterns
                printf "\n3. Check for corruption patterns:\n"
                set $queue_value_0 = *(uint32_t*)$queue_handle
                set $queue_value_4 = *(uint32_t*)((char *)$queue_handle + 4)
                set $queue_value_8 = *(uint32_t*)((char *)$queue_handle + 8)
                
                if $queue_value_0 == 0xFFFFFFFF || $queue_value_0 == 0x00000000
                    printf "   [WARNING]  WARNING: Suspicious value at offset 0: 0x%08x\n", $queue_value_0
                else
                    printf "   [OK] Value at offset 0: 0x%08x (looks reasonable)\n", $queue_value_0
                end
                
                if $queue_value_4 == 0xFFFFFFFF || $queue_value_4 == 0x00000000
                    printf "   [WARNING]  WARNING: Suspicious value at offset 4: 0x%08x\n", $queue_value_4
                else
                    printf "   [OK] Value at offset 4: 0x%08x (looks reasonable)\n", $queue_value_4
                end
                
                # Waiting lists check
                printf "\n--- Waiting Lists Check ---\n"
                printf "[WARNING]  To check waiting task lists:\n"
                printf "  (gdb) print ((Queue_t*)0x%08x)->xTasksWaitingToSend\n", $queue_handle
                printf "  (gdb) print ((Queue_t*)0x%08x)->xTasksWaitingToReceive\n", $queue_handle
                printf "\n[WARNING]  Verify:\n"
                printf "  - List structures are valid (not corrupted)\n"
                printf "  - Tasks in lists have valid TCB addresses\n"
                printf "  - List pointers (pxNext, pxPrevious) are valid\n"
                
                # Summary
                printf "\n=== Queue Integrity Check Summary ===\n"
                printf "Queue Handle: 0x%08x\n", $queue_handle
                printf "\n[WARNING]  TAILORING REQUIRED:\n"
                printf "  - Queue_t structure offsets (FreeRTOS version dependent)\n"
                printf "  - Use 'ptype /o Queue_t' to find exact offsets\n"
                printf "\nFor detailed queue analysis:\n"
                printf "  1. Use 'ptype /o Queue_t' to find structure layout\n"
                printf "  2. Manually check each field using found offsets\n"
                printf "  3. Verify uxMessagesWaiting <= uxLength\n"
                printf "  4. Check waiting task lists for corruption\n"
            end
        end
    end
end
document check_queue_integrity
Check queue integrity (Post-RTOS only).
Usage: check_queue_integrity <queue_handle>
  queue_handle: Address of the queue handle
[Requires stopped target] - Reads queue structure from memory.
[WARNING] TAILORING REQUIRED:
  - Queue_t structure offsets vary by FreeRTOS version
  - Use 'ptype /o Queue_t' to find exact offsets
Note: This function provides basic integrity checks.
For complete analysis, manual inspection using structure layout is required.
Example:
  check_queue_integrity 0x20001000
  check_queue_integrity $my_queue_handle
end

# ============================================================================
# 3.4 Scheduler Analysis
# ============================================================================

# Analyze scheduler status
define analyze_scheduler
    printf "\n=== Scheduler Analysis ===\n"
    
    # First, check if FreeRTOS is started
    # Use configuration variable (set in cm4_config.gs)
    if $CONFIG_PXCURRENTTCB_ADDR == 0
        set $pxCurrentTCB_addr = &pxCurrentTCB
        set $CONFIG_PXCURRENTTCB_ADDR = $pxCurrentTCB_addr
    else
        set $pxCurrentTCB_addr = $CONFIG_PXCURRENTTCB_ADDR
    end
    set $pxCurrentTCB_value = *(void**)$pxCurrentTCB_addr
    
    if $pxCurrentTCB_value == 0
        printf "FreeRTOS is not started (Pre-RTOS phase).\n"
        printf "Scheduler is not running.\n"
        printf "Status: NOT_STARTED\n"
    else
        printf "FreeRTOS is running (Post-RTOS phase).\n"
        printf "Current task TCB: 0x%08x\n", $pxCurrentTCB_value
        printf "\n"
        
        # 1. 스케줄러 실행 상태 확인
        printf "--- Scheduler Execution Status ---\n"
        printf "[WARNING]  NOTE: To check scheduler state, use:\n"
        printf "  (gdb) call xTaskGetSchedulerState()\n"
        printf "  Return values:\n"
        printf "    0 = taskSCHEDULER_NOT_STARTED\n"
        printf "    1 = taskSCHEDULER_RUNNING\n"
        printf "    2 = taskSCHEDULER_SUSPENDED\n"
        printf "\nCurrent indication:\n"
        printf "  pxCurrentTCB is non-NULL (0x%08x) - Scheduler appears to be running\n", $pxCurrentTCB_value
        printf "  [WARNING]  For exact state, call xTaskGetSchedulerState()\n"
        
        # 2. 태스크 전환 가능 여부 확인
        printf "\n--- Task Switching Capability ---\n"
        printf "[WARNING]  To check if task switching is possible:\n"
        printf "  1. Check if scheduler is running (xTaskGetSchedulerState() == RUNNING)\n"
        printf "  2. Check if interrupts are enabled (PRIMASK, BASEPRI)\n"
        printf "  3. Check if there are multiple ready tasks\n"
        printf "\nCurrent interrupt state:\n"
        printf "  PRIMASK = 0x%08x", $primask
        if $primask == 0
            printf " (Interrupts enabled)\n"
        else
            printf " (Interrupts disabled - may prevent task switching)\n"
        end
        printf "  BASEPRI = 0x%08x", $basepri
        if $basepri == 0
            printf " (No base priority masking)\n"
        else
            printf " (Base priority masking active)\n"
        end
        printf "  FAULTMASK = 0x%08x", $faultmask
        if $faultmask == 0
            printf " (Faults enabled)\n"
        else
            printf " (Faults disabled)\n"
        end
        
        # 3. 우선순위 역전 발생 여부 확인 가이드
        printf "\n--- Priority Inversion Detection ---\n"
        printf "[WARNING]  Priority inversion occurs when:\n"
        printf "  - A low-priority task holds a mutex\n"
        printf "  - A high-priority task is waiting for that mutex\n"
        printf "  - A medium-priority task is running (blocking the high-priority task)\n"
        printf "\nTo check for priority inversion:\n"
        printf "  1. Check mutex holders (pxMutexHolder in mutex structures)\n"
        printf "  2. Check task priorities (uxPriority in TCB)\n"
        printf "  3. Check ready task lists (pxReadyTasksLists[])\n"
        printf "  4. Verify mutex holder priority < waiting task priority\n"
        printf "\n[WARNING]  NOTE: FreeRTOS supports priority inheritance for mutexes.\n"
        printf "[WARNING]  If configUSE_MUTEXES and configUSE_PRIORITY_INHERITANCE are enabled,\n"
        printf "    priority inversion should be automatically handled.\n"
        
        # 4. 스케줄러 중지 원인 확인 가이드
        printf "\n--- Scheduler Suspension Cause ---\n"
        printf "[WARNING]  Scheduler can be suspended by:\n"
        printf "  1. vTaskSuspendAll() - Suspends scheduler (nested calls supported)\n"
        printf "  2. xTaskGetSchedulerState() == SUSPENDED\n"
        printf "  3. Critical sections (taskENTER_CRITICAL/taskEXIT_CRITICAL)\n"
        printf "\nTo check scheduler suspension:\n"
        printf "  (gdb) call xTaskGetSchedulerState()\n"
        printf "  If result is 2 (SUSPENDED), scheduler is suspended.\n"
        printf "\nTo check critical section nesting:\n"
        printf "  [WARNING]  Critical section nesting count is internal to FreeRTOS.\n"
        printf "  [WARNING]  Check uxCriticalNesting variable (if available).\n"
        printf "  [WARNING]  Or check if interrupts are disabled (PRIMASK, BASEPRI).\n"
        
        # 5. 현재 실행 중인 태스크 정보
        printf "\n--- Currently Running Task ---\n"
        set $current_tcb = $pxCurrentTCB_value
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        
        # Read TCB fields using configuration offsets
        set $uxPriority = *(uint32_t*)($current_tcb + $CONFIG_TCB_OFFSET_UXPRIORITY)
        printf "Task Priority (offset %d): %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY, $uxPriority
        
        # Read task name (NOTE: pcTaskName is an array, not a pointer!)
        printf "Task Name: "
        if $CONFIG_FREERTOS_USE_TRACE_FACILITY == 1
            set $task_name_addr = $current_tcb + $CONFIG_TCB_OFFSET_PCTASKNAME
            printf "\"%s\"\n", $task_name_addr
        else
            printf "Not available (configUSE_TRACE_FACILITY disabled)\n"
        end
        
        # 6. Ready tasks 확인 가이드
        printf "\n--- Ready Tasks ---\n"
        printf "[WARNING]  To check ready tasks:\n"
        printf "  1. Traverse pxReadyTasksLists[] array\n"
        printf "  2. Check each priority level's list\n"
        printf "  3. Count tasks in each list\n"
        printf "\nTo manually check ready tasks:\n"
        printf "  (gdb) print pxReadyTasksLists[0]  # Priority 0 ready list\n"
        printf "  (gdb) print pxReadyTasksLists[1]  # Priority 1 ready list\n"
        printf "  (gdb) # ... and so on for each priority level\n"
        printf "\n[WARNING]  NOTE: pxReadyTasksLists array size equals configMAX_PRIORITIES (calculated dynamically).\n"
        
        # 7. Tick count 확인 (가능한 경우)
        printf "\n--- Tick Count ---\n"
        printf "[WARNING]  To check system tick count:\n"
        printf "  (gdb) print xTickCount\n"
        printf "  Or: (gdb) call xTaskGetTickCount()\n"
        printf "\n[WARNING]  NOTE: Tick count indicates system uptime in ticks.\n"
        printf "[WARNING]  Tick period depends on configTICK_RATE_HZ.\n"
        
        # Summary
        printf "\n=== Scheduler Analysis Summary ===\n"
        printf "Scheduler Status: "
        if $pxCurrentTCB_value != 0
            printf "RUNNING (pxCurrentTCB is non-NULL)\n"
        else
            printf "NOT_STARTED (pxCurrentTCB is NULL)\n"
        end
        printf "Current Task TCB: 0x%08x\n", $current_tcb
        printf "Interrupt State: "
        if $primask == 0 && $basepri == 0
            printf "Enabled (task switching possible)\n"
        else
            printf "Disabled or masked (task switching may be blocked)\n"
        end
        printf "\nNext steps:\n"
        printf "  1. Call xTaskGetSchedulerState() for exact scheduler state\n"
        printf "  2. Check ready tasks lists (pxReadyTasksLists[])\n"
        printf "  3. Check for priority inversion (mutex holders vs waiting tasks)\n"
        printf "  4. Verify interrupt state (PRIMASK, BASEPRI)\n"
        printf "  5. Check for scheduler suspension (vTaskSuspendAll() calls)\n"
        printf "\n[WARNING]  TAILORING REQUIRED:\n"
        printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
        printf "  - Use 'ptype /o tskTCB' to find exact offsets\n"
    end
end
document analyze_scheduler
Analyze scheduler status (Post-RTOS only).
This function provides:
  - Scheduler execution status
  - Task switching capability
  - Priority inversion detection guidance
  - Scheduler suspension cause guidance
  - Currently running task information
  - Ready tasks guidance
  - Tick count guidance
[Requires stopped target] - Reads registers and TCB structure.
[WARNING] TAILORING REQUIRED:
  - TCB structure offsets vary by FreeRTOS version
  - Use 'ptype /o tskTCB' to find exact offsets
Note: This function provides guidance and basic checks.
For complete analysis, manual inspection and function calls are required.
end
# ============================================================================
# Initialization Message
# ============================================================================

printf "\n"
printf "========================================\n"
printf "  Cortex-M4 FreeRTOS Detection Loaded\n"
printf "  Phase 1: Smart Analysis Foundation\n"
printf "  Phase 2: Pre-RTOS Analysis Tools\n"
printf "  Phase 3: Post-RTOS Analysis Tools\n"
printf "========================================\n"
printf "\n[WARNING]  IMPORTANT: Target-Specific Tailoring Required!\n"
printf "  - TCB structure offsets (FreeRTOS version dependent)\n"
printf "  - Stack boundary symbol (_estack or equivalent)\n"
printf "  - FreeRTOS symbol names (pxCurrentTCB, etc.)\n"
printf "  See file header comments for details.\n"
printf "\nAvailable commands:\n"
printf "\nPhase 1: Smart Analysis Foundation:\n"
printf "  detect_rtos_phase  - Detect FreeRTOS phase (Pre/Post-RTOS)\n"
printf "  detect_context     - Detect execution context\n"
printf "  get_current_task    - Get current task information [WARNING] Tailoring needed\n"
printf "  get_active_stack    - Get active stack pointer info [WARNING] Tailoring needed\n"
printf "\nPhase 2: Pre-RTOS Analysis Tools:\n"
printf "  analyze_fault_pre_rtos - Pre-RTOS fault analysis [WARNING] Tailoring needed\n"
printf "  verify_init_sequence   - Verify initialization sequence\n"
printf "  check_hardware_config  - Check hardware configuration\n"
printf "  analyze_stack_pre_rtos - Pre-RTOS stack analysis [WARNING] Tailoring needed\n"
printf "\nPhase 3: Post-RTOS Analysis Tools:\n"
printf "  analyze_tasks          - Analyze all tasks [WARNING] Tailoring needed\n"
printf "  show_tasks             - Show all tasks in table format (simple/rich mode)\n"
printf "  show_task_info         - Show detailed task information [WARNING] Tailoring needed\n"
printf "  check_task_stacks      - Check task stacks for overflow [WARNING] Tailoring needed\n"
printf "  analyze_fault_post_rtos - Post-RTOS fault analysis [WARNING] Tailoring needed\n"
printf "  analyze_sync_objects    - Analyze synchronization objects [WARNING] Tailoring needed\n"
printf "  check_queue_integrity  - Check queue integrity [WARNING] Tailoring needed\n"
printf "  analyze_scheduler      - Analyze scheduler status [WARNING] Tailoring needed\n"
printf "\n[Can be used while running] - Commands that check symbols:\n"
printf "  check_rtos_symbols - Check if FreeRTOS symbols exist\n"
printf "\nUse 'help <command>' for detailed information.\n"
printf "========================================\n"
printf "\n"


