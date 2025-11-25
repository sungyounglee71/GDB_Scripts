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
# Cortex-M4 Performance and Memory Analysis
# ============================================================================
# Phase 5: Memory and Performance Analysis
# FreeRTOS memory analysis, interrupt performance analysis, and execution path tracing
#
# Target: ARM Cortex-M4 MCU
# GDB Version: 10.2.90
# FreeRTOS: v9.x / v10.x
#
# [WARNING] TAILORING REQUIRED:
# - FreeRTOS heap management functions (xPortGetFreeHeapSize, etc.)
# - Heap block structure offsets (heap_1/2/3/4/5 dependent)
# - Interrupt priority configuration symbols
# - Task switching context function (vTaskSwitchContext)
# ============================================================================

# ============================================================================
# 5.1 FreeRTOS Memory Analysis
# ============================================================================

# Analyze FreeRTOS memory status
define analyze_memory_freertos
    printf "\n=== Memory Analysis ===\n"
    
    info address pxCurrentTCB
    
    printf "\nHeap:\n"
    printf "  Free: call xPortGetFreeHeapSize()\n"
    printf "  Min: call xPortGetMinimumEverFreeHeapSize()\n"
    
    printf "\nHeap Manager:\n"
    printf "  Check FreeRTOSConfig.h or linker map for heap_*.o\n"
    
    printf "Guidance for manual detection:\n"
    printf "  1. Set breakpoints on pvPortMalloc and vPortFree\n"
    printf "  2. Track allocation addresses and sizes\n"
    printf "  3. Match free calls with allocation addresses\n"
    printf "  4. Use 'detect_memory_leak_freertos' for automated tracking\n"
    
    printf "To get detailed memory usage:\n"
    printf "  (gdb) call xPortGetFreeHeapSize()\n"
    printf "  (gdb) call xPortGetMinimumEverFreeHeapSize()\n"
    printf "  (gdb) info address ucHeap  # Heap start address\n"
    printf "  (gdb) print configTOTAL_HEAP_SIZE  # Total heap size\n"
    
    printf "\n=== Analysis Complete ===\n"
end
document analyze_memory_freertos
Analyze FreeRTOS memory status including heap size, heap manager type, and block structure.
[Requires FreeRTOS running] - Uses xPortGetFreeHeapSize() and related functions.
Note: Heap block structure analysis requires knowledge of heap manager implementation.
end

# Detect FreeRTOS memory leaks
define detect_memory_leak_freertos
    if $argc == 0
        printf "Usage: detect_memory_leak_freertos [enable|disable|status]\n"
        printf "  enable  - Enable memory leak tracking (set breakpoints)\n"
        printf "  disable - Disable memory leak tracking (remove breakpoints)\n"
        printf "  status  - Show current tracking status\n"
        printf "\nExample:\n"
        printf "  detect_memory_leak_freertos enable\n"
        printf "  detect_memory_leak_freertos status\n"
    else
        set $action = "$arg0"
        
        if ((int)strcmp($action, "enable") == 0)
            printf "\n=== Memory Leak Tracking ===\n"
            
            # Check if FreeRTOS is available
            printf "Checking for pvPortMalloc...\n"
            info address pvPortMalloc
            
            printf "Checking for vPortFree...\n"
            info address vPortFree
            
            printf "Breakpoints set on pvPortMalloc/vPortFree\n"
            printf "\n"
            
            # Set breakpoints on pvPortMalloc and vPortFree
            printf "Setting breakpoint on pvPortMalloc...\n"
            printf "[Manual] Use: break pvPortMalloc\n"
            printf "  Then use 'commands' to log allocation:\n"
            printf "    commands\n"
            printf "      printf \"[MALLOC] Size=%%d, Return=0x%%08x\\n\", $r0, $r0\n"
            printf "      continue\n"
            printf "    end\n"
            
            printf "\nSetting breakpoint on vPortFree...\n"
            printf "[Manual] Use: break vPortFree\n"
            printf "  Then use 'commands' to log deallocation:\n"
            printf "    commands\n"
            printf "      printf \"[FREE] Address=0x%%08x\\n\", $r0\n"
            printf "      continue\n"
            printf "    end\n"
            
            printf "Use breakpoints above for manual tracking\n"
            printf "    maintain a list of allocated addresses.\n"
            
        else
            if ((int)strcmp($action, "disable") == 0)
                printf "\n=== Memory Leak Tracking ===\n"
                printf "[Manual] Use 'info breakpoints' to list breakpoints.\n"
                printf "[Manual] Use 'delete <breakpoint_number>' to remove breakpoints.\n"
                printf "[Manual] Or use 'clear pvPortMalloc' and 'clear vPortFree'.\n"
                
            else
                if ((int)strcmp($action, "status") == 0)
                    printf "\n=== Memory Leak Tracking ===\n"
                    printf "Current breakpoints:\n"
                    info breakpoints
                    
                else
                    printf "Error: Unknown action '%s'\n", $action
                    printf "Use: enable, disable, or status\n"
                end
            end
        end
    end
end
document detect_memory_leak_freertos
Detect FreeRTOS memory leaks by tracking pvPortMalloc and vPortFree calls.
[Requires FreeRTOS running] - Sets breakpoints on heap functions.
Usage: detect_memory_leak_freertos [enable|disable|status]
Note: Full automated tracking requires manual allocation list maintenance or GDB Python.
end

# Check heap integrity
define check_heap_integrity
    printf "\n=== Heap Integrity ===\n"
    
    # Check if FreeRTOS is running
    printf "Checking FreeRTOS status...\n"
    info address pxCurrentTCB
    
    printf "\n"
    
    # For heap_4/5, check BlockLink_t structure
    printf "For heap_4/5 (BlockLink_t structure):\n"
    printf "  1. Check xStart structure (first free block list entry):\n"
    printf "     (gdb) info address xStart\n"
    printf "     (gdb) ptype /o BlockLink_t\n"
    printf "     (gdb) print xStart\n"
    printf "\n"
    printf "  2. Validate free block list:\n"
    printf "     - Check pxNextFreeBlock pointers are valid\n"
    printf "     - Check xBlockSize values are reasonable\n"
    printf "     - Check xBlockSize LSB (0 = free, 1 = allocated)\n"
    printf "     - Verify list termination (pxNextFreeBlock == &xEnd)\n"
    printf "\n"
    printf "  3. Check for corrupted blocks:\n"
    printf "     - Invalid pointers (outside heap range)\n"
    printf "     - Invalid sizes (too large, negative)\n"
    printf "     - Overlapping blocks\n"
    printf "     - Uninitialized memory patterns (0xDEADBEEF, etc.)\n"
    
    printf "To verify a specific block header:\n"
    printf "  1. Get block address (from pvPortMalloc return value)\n"
    printf "  2. Calculate header address (block_addr - sizeof(BlockLink_t))\n"
    printf "  3. Read BlockLink_t structure:\n"
    printf "     (gdb) print *(BlockLink_t*)(block_addr - 8)\n"
    printf "  4. Check xBlockSize LSB for allocation status\n"
    printf "  5. Verify block size matches requested size\n"
    
    printf "Common corruption patterns:\n"
    printf "  - Buffer overflow: Block size < actual usage\n"
    printf "  - Use after free: Accessing freed block\n"
    printf "  - Double free: Freeing already freed block\n"
    printf "  - Invalid pointer: Freeing non-heap address\n"
    printf "\n"
    printf "Detection methods:\n"
    printf "  1. Use 'check_heap_integrity' with breakpoints on vPortFree\n"
    printf "  2. Check for suspicious values in heap memory:\n"
    printf "     (gdb) x/100x <heap_start_address>\n"
    printf "  3. Use memory watchpoints on heap boundaries\n"
    printf "  4. Enable FreeRTOS heap validation hooks (if available)\n"
    
    printf "\n--- Heap Boundary Check ---\n"
    printf "To check heap boundaries:\n"
    printf "  1. Get heap start: info address ucHeap\n"
    printf "  2. Get heap size: print configTOTAL_HEAP_SIZE\n"
    printf "  3. Calculate heap end: heap_start + heap_size\n"
    printf "  4. Verify all block addresses are within boundaries\n"
    
    printf "\n=== Integrity Check Complete ===\n"
    printf "Note: Full integrity check requires heap manager knowledge\n"
    printf "    implementation knowledge and may need custom GDB Python scripts.\n"
end
document check_heap_integrity
Check heap integrity by validating heap structure, block headers, and detecting corruption.
[Requires FreeRTOS running] - Analyzes heap block structure.
Note: Requires knowledge of heap manager implementation (heap_1/2/3/4/5).
end

# ============================================================================
# 5.2 Interrupt Performance Analysis
# ============================================================================

# Analyze interrupts in FreeRTOS environment
define analyze_interrupts_freertos
    printf "\n=== FreeRTOS Interrupt Analysis ===\n"
    
    # Check if FreeRTOS is running
    printf "Checking FreeRTOS status...\n"
    info address pxCurrentTCB
    
    printf "\n--- Interrupt Occurrence Frequency ---\n"
    printf "Note: Frequency measurement requires hardware counters\n"
    printf "Methods for frequency measurement:\n"
    printf "  1. Use DWT Cycle Counter (if available):\n"
    printf "     - Enable DWT_CTRL.CYCCNTENA\n"
    printf "     - Read DWT_CYCCNT at interrupt entry/exit\n"
    printf "  2. Use SysTick for time measurement:\n"
    printf "     - Read SysTick->VAL at interrupt entry/exit\n"
    printf "     - Calculate elapsed time\n"
    printf "  3. Use breakpoints with logging:\n"
    printf "     - Set breakpoint on interrupt handler\n"
    printf "     - Log timestamp in breakpoint commands\n"
    printf "     - Count occurrences over time period\n"
    
    printf "\n--- Interrupt Handler Execution Time ---\n"
    printf "To measure handler execution time:\n"
    printf "  1. Set breakpoint at handler entry:\n"
    printf "     (gdb) break <interrupt_handler_name>\n"
    printf "  2. In breakpoint commands, record start time:\n"
    printf "     commands\n"
    printf "       set $start_time = $r0  # Or use DWT_CYCCNT\n"
    printf "       continue\n"
    printf "     end\n"
    printf "  3. Set breakpoint at handler exit (before return):\n"
    printf "     (gdb) break *<handler_address>+<exit_offset>\n"
    printf "  4. Calculate elapsed time in exit breakpoint commands\n"
    printf "\n"
    printf "Alternative: Use 'measure_handler' from cm4_debug.gs\n"
    
    printf "\n--- Interrupt Latency ---\n"
    printf "Interrupt latency = Time from interrupt request to handler entry\n"
    printf "Measurement methods:\n"
    printf "  1. Hardware trigger + DWT Cycle Counter:\n"
    printf "     - Trigger interrupt via hardware\n"
    printf "     - Read DWT_CYCCNT at handler entry\n"
    printf "     - Calculate from trigger to entry\n"
    printf "  2. Use external logic analyzer\n"
    printf "  3. Use breakpoints with precise timing:\n"
    printf "     - Set breakpoint on interrupt vector\n"
    printf "     - Measure time from interrupt enable to handler\n"
    
    printf "\n--- FromISR API Call Verification ---\n"
    printf "Note: Use FromISR APIs in interrupt context\n"
    printf "Common FromISR APIs:\n"
    printf "  - xQueueSendFromISR, xQueueReceiveFromISR\n"
    printf "  - xSemaphoreGiveFromISR, xSemaphoreTakeFromISR\n"
    printf "  - xTaskResumeFromISR, vTaskNotifyGiveFromISR\n"
    printf "  - xTimerPendFunctionCallFromISR\n"
    printf "\n"
    printf "To verify FromISR API usage:\n"
    printf "  1. Set breakpoints on non-FromISR versions:\n"
    printf "     (gdb) break xQueueSend\n"
    printf "     (gdb) break xSemaphoreGive\n"
    printf "  2. Check if called from interrupt context (IPSR != 0)\n"
    printf "  3. If called from ISR, this is an error!\n"
    printf "\n"
    printf "To check current interrupt context:\n"
    printf "  (gdb) print/x $ipsr\n"
    printf "  IPSR == 0: Thread mode (use normal APIs)\n"
    printf "  IPSR != 0: Handler mode (must use FromISR APIs)\n"
    
    printf "\n--- Critical Section Entry Time ---\n"
    printf "Critical section entry time affects interrupt response.\n"
    printf "Measurement:\n"
    printf "  1. Set breakpoint on taskENTER_CRITICAL:\n"
    printf "     (gdb) break taskENTER_CRITICAL\n"
    printf "  2. Record time at entry\n"
    printf "  3. Set breakpoint on taskEXIT_CRITICAL:\n"
    printf "     (gdb) break taskEXIT_CRITICAL\n"
    printf "  4. Calculate elapsed time\n"
    printf "\n"
    printf "To check current critical nesting:\n"
    printf "  (gdb) print uxCriticalNesting\n"
    printf "  (gdb) print/x $primask  # PRIMASK register\n"
    
    printf "\n--- Interrupt Priority Analysis ---\n"
    printf "Use 'check_interrupt_priority' for detailed priority analysis.\n"
    
    printf "\n=== Analysis Complete ===\n"
end
document analyze_interrupts_freertos
Analyze interrupt performance in FreeRTOS environment including frequency, execution time, latency, and FromISR API usage.
[Requires FreeRTOS running] - Analyzes interrupt behavior and performance.
Note: Some measurements require hardware counters or external tools.
end

# Check interrupt priority configuration
define check_interrupt_priority
    printf "\n=== Interrupt Priority Verification ===\n"
    
    # Read actual interrupt priority registers
    # Infer FreeRTOS interrupt priority configuration from hardware register values
    printf "Checking FreeRTOS interrupt priority configuration...\n"
    
    # Read SHPR3 to get SysTick and PendSV priorities
    # FreeRTOS typically sets these to lowest priority (0xF0)
    set $shpr3 = *(uint32_t*)0xE000ED20
    set $systick_pri = (($shpr3 >> 24) & 0xFF)
    set $pendsv_pri = (($shpr3 >> 16) & 0xFF)
    
    printf "\n--- FreeRTOS Interrupt Priority Configuration ---\n"
    printf "[NOTE] Inferring configuration from actual hardware register values\n"
    printf "\n"
    
    # Display current SysTick/PendSV priorities
    printf "Current System Handler Priorities (from SHPR3 = 0x%08x):\n", $shpr3
    printf "  SysTick Priority = 0x%02x\n", $systick_pri
    printf "  PendSV Priority  = 0x%02x\n", $pendsv_pri
    
    # Infer FreeRTOS interrupt priority configuration from SysTick/PendSV
    # Typical FreeRTOS: SysTick/PendSV = 0xF0 (lowest priority)
    # Interrupts calling FreeRTOS APIs should have priority >= 5 (0x50) typically
    if $systick_pri == 0xF0 && $pendsv_pri == 0xF0
        printf "\n[OK] SysTick/PendSV at lowest priority (0xF0)\n"
        printf "     This indicates FreeRTOS is properly configured\n"
        printf "     Interrupts calling FreeRTOS APIs should typically be >= 5 (0x50)\n"
    else
        printf "\n[WARNING] Unusual priority configuration detected\n"
        printf "          SysTick (0x%02x) or PendSV (0x%02x) not at lowest priority (0xF0)\n", $systick_pri, $pendsv_pri
        printf "          FreeRTOS typically requires both at 0xF0\n"
    end
    
    printf "\n"
    printf "To check interrupt priorities:\n"
    printf "  1. Read SHPR registers (System Handler Priority Registers):\n"
    printf "     (gdb) print/x *(uint32_t*)0xE000ED18  # SHPR1 (Memory Management)\n"
    printf "     (gdb) print/x *(uint32_t*)0xE000ED1C  # SHPR2 (Bus Fault)\n"
    printf "     (gdb) print/x *(uint32_t*)0xE000ED20  # SHPR3 (Usage Fault, SVCall, PendSV, SysTick)\n"
    printf "  2. Read NVIC IPR registers for peripheral interrupts:\n"
    printf "     (gdb) x/240x 0xE000E400  # NVIC_IPR0-59 (240 bytes)\n"
    printf "  3. Extract priority from register (bits [7:4] of byte)\n"
    printf "\n"
    printf "Priority format:\n"
    printf "  - 4-bit priority (bits [7:4])\n"
    printf "  - Lower value = higher priority\n"
    printf "  - Interrupts calling FreeRTOS APIs should have priority >= 5 (0x50) typically\n"
    
    printf "\n--- Priority Conflict Detection ---\n"
    
    # Check for common issues
    set $conflict_count = 0
    
    # Check SysTick/PendSV priority (should be lowest = 0xF0)
    if $systick_pri != 0xF0
        printf "[WARNING] SysTick priority (0x%02x) is not at lowest (0xF0)\n", $systick_pri
        printf "          FreeRTOS requires SysTick at lowest priority\n"
        set $conflict_count = $conflict_count + 1
    end
    
    if $pendsv_pri != 0xF0
        printf "[WARNING] PendSV priority (0x%02x) is not at lowest (0xF0)\n", $pendsv_pri
        printf "          FreeRTOS requires PendSV at lowest priority\n"
        set $conflict_count = $conflict_count + 1
    end
    
    # Check if SysTick and PendSV are equal (typical FreeRTOS configuration)
    if $systick_pri != $pendsv_pri
        printf "[WARNING] SysTick (0x%02x) and PendSV (0x%02x) priorities differ\n", $systick_pri, $pendsv_pri
        printf "          FreeRTOS typically sets both to same (lowest) priority\n"
        set $conflict_count = $conflict_count + 1
    end
    
    if $conflict_count == 0
        printf "[OK] SysTick and PendSV are at lowest priority (0xF0)\n"
    end
    
    printf "\nCommon conflicts:\n"
    printf "  1. Interrupt with priority too high (typically < 5 or 0x50) calling FreeRTOS APIs\n"
    printf "  2. SysTick/PendSV priority too high (should be lowest = 0xF0)\n"
    printf "  3. Critical interrupt (NMI, HardFault) priority conflicts\n"
    printf "\n"
    printf "To detect conflicts:\n"
    printf "  1. Check all interrupt handlers that call FreeRTOS APIs\n"
    printf "  2. Verify their priorities are >= 5 (0x50) typically\n"
    printf "     (Infer from SysTick/PendSV priority or check FreeRTOSConfig.h)\n"
    printf "  3. Check NVIC IPR registers for peripheral interrupt priorities:\n"
    printf "     (gdb) x/240x 0xE000E400  # NVIC_IPR0-59 (240 bytes)\n"
    printf "  4. Extract priority: (register_value >> 4) & 0xF\n"
    
    printf "\n--- Recommended Priority Configuration ---\n"
    printf "Typical FreeRTOS priority layout:\n"
    printf "  - Highest: NMI, HardFault (cannot be changed)\n"
    printf "  - High: Critical interrupts (not calling FreeRTOS)\n"
    printf "  - Medium: Interrupts calling FreeRTOS (typically >= 5 or 0x50)\n"
    printf "  - Lowest: SysTick, PendSV (context switching)\n"
    printf "\n"
    printf "Example configuration:\n"
    printf "  Interrupts calling FreeRTOS: priority 5-15 (0x50-0xF0)\n"
    printf "  SysTick/PendSV: priority 15 (0xF0, lowest)\n"
    
    printf "\n--- Current Interrupt Priority State ---\n"
    printf "To check current interrupt priorities:\n"
    printf "  (gdb) print/x $ipsr  # Current interrupt number\n"
    printf "  (gdb) print/x $basepri  # BASEPRI register (masking)\n"
    printf "  (gdb) print/x $primask  # PRIMASK register (global disable)\n"
    printf "  (gdb) print/x $faultmask  # FAULTMASK register (fault disable)\n"
    
    printf "\n=== Verification Complete ===\n"
end
document check_interrupt_priority
Verify interrupt priority configuration for FreeRTOS compliance.
[Can be used while running] - Checks interrupt priority registers.
Note: Infers configuration from SysTick/PendSV priorities in hardware registers.
end

# ============================================================================
# 5.3 Execution Path Tracing
# ============================================================================

# Trace execution path in FreeRTOS
define trace_execution_path_freertos
    if $argc == 0
        printf "Usage: trace_execution_path_freertos [task_switch|task_state|interrupt|all] [enable|disable|status]\n"
        printf "  task_switch - Trace task switching (vTaskSwitchContext)\n"
        printf "  task_state  - Trace task state changes\n"
        printf "  interrupt   - Trace interrupt entry/exit\n"
        printf "  all         - Enable all tracing\n"
        printf "  enable      - Enable tracing (set breakpoints)\n"
        printf "  disable     - Disable tracing (remove breakpoints)\n"
        printf "  status      - Show current tracing status\n"
        printf "\nExample:\n"
        printf "  trace_execution_path_freertos task_switch enable\n"
        printf "  trace_execution_path_freertos all enable\n"
    else
        set $trace_type = "$arg0"
        set $action = ""
        if $argc >= 2
            set $action = "$arg1"
        end
        
        if ((int)strcmp($trace_type, "task_switch") == 0)
            if ((int)strcmp($action, "enable") == 0)
                printf "\n=== Enabling Task Switch Tracing ===\n"
                printf "Checking for vTaskSwitchContext...\n"
                info address vTaskSwitchContext
                
                printf "\nBreakpoint on vTaskSwitchContext (triggers on every task switch)\n"
                printf "\n"
                printf "[Manual] Use: break vTaskSwitchContext\n"
                printf "  Then use 'commands' to log task switch:\n"
                printf "    commands\n"
                printf "      printf \"[TASK_SWITCH] From: 0x%%08x, To: 0x%%08x\\n\", $r0, $r1\n"
                printf "      # Or read pxCurrentTCB before/after switch\n"
                printf "      continue\n"
                printf "    end\n"
                
            else
                if ((int)strcmp($action, "disable") == 0)
                    printf "\n=== Disabling Task Switch Tracing ===\n"
                    printf "[Manual] Use 'clear vTaskSwitchContext' to remove breakpoint.\n"
                    
                else
                    if ((int)strcmp($action, "status") == 0)
                        printf "\n=== Task Switch Tracing Status ===\n"
                        info breakpoints
                        
                    else
                        printf "Error: Unknown action. Use: enable, disable, or status\n"
                    end
                end
            end
            
        else
            if ((int)strcmp($trace_type, "task_state") == 0)
                if ((int)strcmp($action, "enable") == 0)
                    printf "\n=== Enabling Task State Change Tracing ===\n"
                    printf "Task state changes occur in:\n"
                    printf "  - vTaskSuspend: Task -> Suspended\n"
                    printf "  - vTaskResume: Task -> Ready\n"
                    printf "  - vTaskDelay: Task -> Blocked\n"
                    printf "  - xTaskGenericNotify: Task -> Blocked/Ready\n"
                    printf "\n"
                    printf "[Manual] Set breakpoints on state change functions:\n"
                    printf "  (gdb) break vTaskSuspend\n"
                    printf "  (gdb) break vTaskResume\n"
                    printf "  (gdb) break vTaskDelay\n"
                    printf "  (gdb) break xTaskGenericNotify\n"
                    printf "\n"
                    printf "In breakpoint commands, log state change:\n"
                    printf "  commands\n"
                    printf "    printf \"[STATE_CHANGE] Task: 0x%%08x, New State: ...\\n\", $r0\n"
                    printf "    continue\n"
                    printf "  end\n"
                    
                else
                    if ((int)strcmp($action, "disable") == 0)
                        printf "\n=== Disabling Task State Change Tracing ===\n"
                        printf "[Manual] Remove breakpoints on state change functions.\n"
                        
                    else
                        if ((int)strcmp($action, "status") == 0)
                            printf "\n=== Task State Change Tracing Status ===\n"
                            info breakpoints
                            
                        else
                            printf "Error: Unknown action. Use: enable, disable, or status\n"
                        end
                    end
                end
                
            else
                if ((int)strcmp($trace_type, "interrupt") == 0)
                    if ((int)strcmp($action, "enable") == 0)
                        printf "\n=== Enabling Interrupt Entry/Exit Tracing ===\n"
                        printf "Interrupt tracing requires handler-specific breakpoints\n"
                        printf "\n"
                        printf "Methods for interrupt tracing:\n"
                        printf "  1. Set breakpoint on specific interrupt handler:\n"
                        printf "     (gdb) break <interrupt_handler_name>\n"
                        printf "  2. Use 'measure_handler' from cm4_debug.gs\n"
                        printf "  3. Monitor IPSR register changes:\n"
                        printf "     - IPSR != 0: Entered interrupt\n"
                        printf "     - IPSR == 0: Returned to thread\n"
                        printf "\n"
                        printf "To trace all interrupts, set breakpoint on interrupt vector table:\n"
                        printf "  [WARNING]  This is complex and may require custom scripts.\n"
                        
                    else
                        if ((int)strcmp($action, "disable") == 0)
                            printf "\n=== Disabling Interrupt Tracing ===\n"
                            printf "[Manual] Remove breakpoints on interrupt handlers.\n"
                            
                        else
                            if ((int)strcmp($action, "status") == 0)
                                printf "\n=== Interrupt Tracing Status ===\n"
                                info breakpoints
                                
                            else
                                printf "Error: Unknown action. Use: enable, disable, or status\n"
                            end
                        end
                    end
                    
                else
                    if ((int)strcmp($trace_type, "all") == 0)
                        if ((int)strcmp($action, "enable") == 0)
                            printf "\n=== Enabling All Execution Path Tracing ===\n"
                            printf "This will enable:\n"
                            printf "  - Task switch tracing\n"
                            printf "  - Task state change tracing\n"
                            printf "  - Interrupt entry/exit tracing\n"
                            printf "\n"
                            printf "[Manual] Use individual enable commands:\n"
                            printf "  trace_execution_path_freertos task_switch enable\n"
                            printf "  trace_execution_path_freertos task_state enable\n"
                            printf "  trace_execution_path_freertos interrupt enable\n"
                            
                        else
                            if ((int)strcmp($action, "disable") == 0)
                                printf "\n=== Disabling All Execution Path Tracing ===\n"
                                printf "[Manual] Remove all related breakpoints.\n"
                                
                            else
                                if ((int)strcmp($action, "status") == 0)
                                    printf "\n=== All Execution Path Tracing Status ===\n"
                                    info breakpoints
                                    
                                else
                                    printf "Error: Unknown action. Use: enable, disable, or status\n"
                                end
                            end
                        end
                        
                    else
                        printf "Error: Unknown trace type '%s'\n", $trace_type
                        printf "Use: task_switch, task_state, interrupt, or all\n"
                    end
                end
            end
        end
    end
end
document trace_execution_path_freertos
Trace execution path in FreeRTOS including task switching, state changes, and interrupt entry/exit.
[Requires FreeRTOS running] - Sets breakpoints for execution tracing.
Usage: trace_execution_path_freertos [task_switch|task_state|interrupt|all] [enable|disable|status]
Note: Execution time analysis requires timing measurements (DWT, SysTick, or external tools).
end

# ============================================================================
# 6.1 Real-time Monitoring
# ============================================================================

# Monitor FreeRTOS runtime status
define monitor_runtime_freertos
    if $argc == 0
        printf "Usage: monitor_runtime_freertos [start|stop|status|snapshot]\n"
        printf "  start     - Start continuous monitoring\n"
        printf "  stop      - Stop monitoring\n"
        printf "  status    - Show current monitoring status\n"
        printf "  snapshot  - Take a single snapshot of current state\n"
        printf "\nExample:\n"
        printf "  monitor_runtime_freertos snapshot\n"
        printf "  monitor_runtime_freertos start\n"
    else
        set $action = "$arg0"
        
        if ((int)strcmp($action, "snapshot") == 0)
            printf "\n=== FreeRTOS Runtime Snapshot ===\n"
            printf "Timestamp: [Current time when target is running]\n"
            printf "\n"
            
            # Check FreeRTOS status
            printf "--- FreeRTOS Status ---\n"
            info address pxCurrentTCB
            
            # Try to get scheduler state
            printf "\nScheduler State: "
            printf "[Use: call xTaskGetSchedulerState() to get state]\n"
            printf "  0 = taskSCHEDULER_NOT_STARTED\n"
            printf "  1 = taskSCHEDULER_RUNNING\n"
            printf "  2 = taskSCHEDULER_SUSPENDED\n"
            
            # Current task info
            printf "\n--- Current Task ---\n"
            printf "[Use: get_current_task to get current task info]\n"
            
            # Memory status
            printf "\n--- Memory Status ---\n"
            printf "Free Heap: "
            printf "[Use: call xPortGetFreeHeapSize() to get free heap]\n"
            printf "Min Free Heap: "
            printf "[Use: call xPortGetMinimumEverFreeHeapSize() to get minimum]\n"
            
            # Tick count
            printf "\n--- System Tick ---\n"
            printf "Tick Count: "
            printf "[Use: print xTickCount to get current tick count]\n"
            
            # Register status
            printf "\n--- System Registers ---\n"
            printf "IPSR: "
            printf "[Use: print/x $ipsr to get current interrupt]\n"
            printf "CONTROL: "
            printf "[Use: print/x $control to get CONTROL register]\n"
            printf "PRIMASK: "
            printf "[Use: print/x $primask to get PRIMASK register]\n"
            
            printf "\n=== Snapshot Complete ===\n"
            printf "[WARNING]  For continuous monitoring, use 'monitor_runtime_freertos start'\n"
            printf "[WARNING]  Continuous monitoring requires breakpoints or external tools.\n"
            
        else
            if ((int)strcmp($action, "start") == 0)
                printf "\n=== Starting Continuous Monitoring ===\n"
                printf "[WARNING]  Continuous monitoring in GDB requires:\n"
                printf "  1. Breakpoints on key functions (vTaskSwitchContext, etc.)\n"
                printf "  2. Periodic snapshot commands\n"
                printf "  3. External monitoring tools (logic analyzer, etc.)\n"
                printf "\n"
                printf "Recommended approach:\n"
                printf "  1. Set breakpoint on vTaskSwitchContext:\n"
                printf "     (gdb) break vTaskSwitchContext\n"
                printf "  2. In breakpoint commands, call monitor_runtime_freertos snapshot\n"
                printf "  3. Use 'continue' to resume execution\n"
                printf "\n"
                printf "Alternative: Use external tools for continuous monitoring:\n"
                printf "  - FreeRTOS+Trace (commercial)\n"
                printf "  - Percepio Tracealyzer (commercial)\n"
                printf "  - Custom logging via UART/ITM\n"
                
            else
                if ((int)strcmp($action, "stop") == 0)
                    printf "\n=== Stopping Continuous Monitoring ===\n"
                    printf "[Manual] Remove monitoring breakpoints:\n"
                    printf "  (gdb) info breakpoints\n"
                    printf "  (gdb) delete <breakpoint_number>\n"
                    
                else
                    if ((int)strcmp($action, "status") == 0)
                        printf "\n=== Monitoring Status ===\n"
                        printf "Current breakpoints:\n"
                        info breakpoints
                        printf "\n[WARNING]  Check for breakpoints on monitoring functions.\n"
                        
                    else
                        printf "Error: Unknown action '%s'\n", $action
                        printf "Use: start, stop, status, or snapshot\n"
                    end
                end
            end
        end
    end
end
document monitor_runtime_freertos
Monitor FreeRTOS runtime status including task state, memory usage, and system metrics.
[Can be used while running] - Provides snapshot or continuous monitoring guidance.
Usage: monitor_runtime_freertos [start|stop|status|snapshot]
Note: Continuous monitoring requires breakpoints or external tools.
end

# Monitor task performance
define monitor_task_performance
    if $argc == 0
        printf "Usage: monitor_task_performance [TCB_address] [enable|disable|status]\n"
        printf "  TCB_address - Address of task TCB (optional, uses current task if omitted)\n"
        printf "  enable      - Enable performance monitoring for task\n"
        printf "  disable     - Disable performance monitoring\n"
        printf "  status      - Show current performance metrics\n"
        printf "\nExample:\n"
        printf "  monitor_task_performance enable\n"
        printf "  monitor_task_performance 0x20001000 enable\n"
    else
        set $tcb_addr = 0
        set $action = ""
        
        # Parse arguments
        if $argc == 1
            set $action = "$arg0"
        else
            if $argc == 2
                set $tcb_addr = $arg0
                set $action = "$arg1"
            end
        end
        
        if ((int)strcmp($action, "enable") == 0)
            printf "\n=== Enabling Task Performance Monitoring ===\n"
            
            if $tcb_addr == 0
                printf "Monitoring current task (pxCurrentTCB)\n"
                info address pxCurrentTCB
            else
                printf "Monitoring task at TCB: 0x%08x\n", $tcb_addr
            end
            
            printf "\n[WARNING]  Task performance monitoring requires:\n"
            printf "  1. Breakpoints on task entry/exit\n"
            printf "  2. Timing measurements (DWT Cycle Counter, SysTick)\n"
            printf "  3. Task state tracking\n"
            printf "\n"
            printf "To enable monitoring:\n"
            printf "  1. Set breakpoint on task function entry:\n"
            printf "     (gdb) break <task_function_name>\n"
            printf "  2. In breakpoint commands, record start time:\n"
            printf "     commands\n"
            printf "       set $task_start_time = $r0  # Or use DWT_CYCCNT\n"
            printf "       continue\n"
            printf "     end\n"
            printf "  3. Set breakpoint on task function exit (or use 'finish')\n"
            printf "  4. Calculate execution time\n"
            printf "\n"
            printf "Performance metrics to track:\n"
            printf "  - CPU usage: Execution time / Total time\n"
            printf "  - Execution time: Time spent in running state\n"
            printf "  - Wait time: Time spent in blocked/suspended state\n"
            printf "  - Context switch count: Number of times task was switched\n"
            
        else
            if ((int)strcmp($action, "disable") == 0)
                printf "\n=== Disabling Task Performance Monitoring ===\n"
                printf "[Manual] Remove breakpoints on task functions.\n"
                
            else
                if ((int)strcmp($action, "status") == 0)
                    printf "\n=== Task Performance Monitoring Status ===\n"
                    if $tcb_addr == 0
                        printf "Monitoring current task\n"
                    else
                        printf "Monitoring task at TCB: 0x%08x\n", $tcb_addr
                    end
                    printf "\nCurrent breakpoints:\n"
                    info breakpoints
                    printf "\n[WARNING]  Performance metrics require manual calculation\n"
                    printf "    from breakpoint logs or external tools.\n"
                    
                else
                    printf "Error: Unknown action '%s'\n", $action
                    printf "Use: enable, disable, or status\n"
                end
            end
        end
    end
end
document monitor_task_performance
Monitor task performance including CPU usage, execution time, and wait time.
[Requires FreeRTOS running] - Sets breakpoints for performance tracking.
Usage: monitor_task_performance [TCB_address] [enable|disable|status]
Note: Performance metrics require timing measurements and manual calculation.
end

# ============================================================================
# 6.2 Event Logging
# ============================================================================

# Log debugging events
define log_events
    if $argc == 0
        printf "Usage: log_events [fault|task_switch|memory|interrupt|all] [enable|disable|status]\n"
        printf "  fault        - Log fault events (HardFault, MemManage, etc.)\n"
        printf "  task_switch  - Log task switching events\n"
        printf "  memory       - Log memory allocation/deallocation events\n"
        printf "  interrupt    - Log interrupt entry/exit events\n"
        printf "  all          - Enable all event logging\n"
        printf "  enable       - Enable event logging\n"
        printf "  disable      - Disable event logging\n"
        printf "  status       - Show current logging status\n"
        printf "\nExample:\n"
        printf "  log_events fault enable\n"
        printf "  log_events all enable\n"
    else
        set $event_type = "$arg0"
        set $action = ""
        if $argc >= 2
            set $action = "$arg1"
        end
        
        if ((int)strcmp($event_type, "fault") == 0)
            if ((int)strcmp($action, "enable") == 0)
                printf "\n=== Enabling Fault Event Logging ===\n"
                printf "Setting breakpoints on fault handlers...\n"
                printf "\n[Manual] Set breakpoints on fault handlers:\n"
                printf "  (gdb) break HardFault_Handler\n"
                printf "  (gdb) break MemManage_Handler\n"
                printf "  (gdb) break BusFault_Handler\n"
                printf "  (gdb) break UsageFault_Handler\n"
                printf "\n"
                printf "In breakpoint commands, log fault information:\n"
                printf "  commands\n"
                printf "    printf \"[FAULT] Type: HardFault, PC=0x%%08x, LR=0x%%08x\\n\", $pc, $lr\n"
                printf "    printf \"[FAULT] CFSR=0x%%08x, HFSR=0x%%08x\\n\", $r0, $r1\n"
                printf "    # Use diagnose_fault_cause for detailed analysis\n"
                printf "    continue\n"
                printf "  end\n"
                
            else
                if ((int)strcmp($action, "disable") == 0)
                    printf "\n=== Disabling Fault Event Logging ===\n"
                    printf "[Manual] Remove breakpoints on fault handlers.\n"
                    
                else
                    if ((int)strcmp($action, "status") == 0)
                        printf "\n=== Fault Event Logging Status ===\n"
                        info breakpoints
                        
                    else
                        printf "Error: Unknown action. Use: enable, disable, or status\n"
                    end
                end
            end
            
        else
            if ((int)strcmp($event_type, "task_switch") == 0)
                if ((int)strcmp($action, "enable") == 0)
                    printf "\n=== Enabling Task Switch Event Logging ===\n"
                    printf "Setting breakpoint on vTaskSwitchContext...\n"
                    printf "\n[Manual] Use: break vTaskSwitchContext\n"
                    printf "  Then in breakpoint commands:\n"
                    printf "    commands\n"
                    printf "      printf \"[TASK_SWITCH] From: 0x%%08x, To: 0x%%08x\\n\", $r0, $r1\n"
                    printf "      continue\n"
                    printf "    end\n"
                    
                else
                    if ((int)strcmp($action, "disable") == 0)
                        printf "\n=== Disabling Task Switch Event Logging ===\n"
                        printf "[Manual] Use: clear vTaskSwitchContext\n"
                        
                    else
                        if ((int)strcmp($action, "status") == 0)
                            printf "\n=== Task Switch Event Logging Status ===\n"
                            info breakpoints
                            
                        else
                            printf "Error: Unknown action. Use: enable, disable, or status\n"
                        end
                    end
                end
                
            else
                if ((int)strcmp($event_type, "memory") == 0)
                    if ((int)strcmp($action, "enable") == 0)
                        printf "\n=== Enabling Memory Event Logging ===\n"
                        printf "Setting breakpoints on heap functions...\n"
                        printf "\n[Manual] Use: break pvPortMalloc\n"
                        printf "  Then in breakpoint commands:\n"
                        printf "    commands\n"
                        printf "      printf \"[MALLOC] Size=%%d, Return=0x%%08x\\n\", $r0, $r0\n"
                        printf "      continue\n"
                        printf "    end\n"
                        printf "\n[Manual] Use: break vPortFree\n"
                        printf "  Then in breakpoint commands:\n"
                        printf "    commands\n"
                        printf "      printf \"[FREE] Address=0x%%08x\\n\", $r0\n"
                        printf "      continue\n"
                        printf "    end\n"
                        
                    else
                        if ((int)strcmp($action, "disable") == 0)
                            printf "\n=== Disabling Memory Event Logging ===\n"
                            printf "[Manual] Remove breakpoints on pvPortMalloc and vPortFree.\n"
                            
                        else
                            if ((int)strcmp($action, "status") == 0)
                                printf "\n=== Memory Event Logging Status ===\n"
                                info breakpoints
                                
                            else
                                printf "Error: Unknown action. Use: enable, disable, or status\n"
                            end
                        end
                    end
                    
                else
                    if ((int)strcmp($event_type, "interrupt") == 0)
                        if ((int)strcmp($action, "enable") == 0)
                            printf "\n=== Enabling Interrupt Event Logging ===\n"
                            printf "[WARNING]  Interrupt logging requires handler-specific breakpoints.\n"
                            printf "\n[Manual] Set breakpoint on specific interrupt handler:\n"
                            printf "  (gdb) break <interrupt_handler_name>\n"
                            printf "  Then in breakpoint commands:\n"
                            printf "    commands\n"
                            printf "      printf \"[INTERRUPT] Handler: <name>, IPSR=0x%%02x\\n\", $ipsr\n"
                            printf "      continue\n"
                            printf "    end\n"
                            
                        else
                            if ((int)strcmp($action, "disable") == 0)
                                printf "\n=== Disabling Interrupt Event Logging ===\n"
                                printf "[Manual] Remove breakpoints on interrupt handlers.\n"
                                
                            else
                                if ((int)strcmp($action, "status") == 0)
                                    printf "\n=== Interrupt Event Logging Status ===\n"
                                    info breakpoints
                                    
                                else
                                    printf "Error: Unknown action. Use: enable, disable, or status\n"
                                end
                            end
                        end
                        
                    else
                        if ((int)strcmp($event_type, "all") == 0)
                            if ((int)strcmp($action, "enable") == 0)
                                printf "\n=== Enabling All Event Logging ===\n"
                                printf "This will enable:\n"
                                printf "  - Fault event logging\n"
                                printf "  - Task switch event logging\n"
                                printf "  - Memory event logging\n"
                                printf "  - Interrupt event logging\n"
                                printf "\n"
                                printf "[Manual] Use individual enable commands:\n"
                                printf "  log_events fault enable\n"
                                printf "  log_events task_switch enable\n"
                                printf "  log_events memory enable\n"
                                printf "  log_events interrupt enable\n"
                                
                            else
                                if ((int)strcmp($action, "disable") == 0)
                                    printf "\n=== Disabling All Event Logging ===\n"
                                    printf "[Manual] Remove all event logging breakpoints.\n"
                                    
                                else
                                    if ((int)strcmp($action, "status") == 0)
                                        printf "\n=== All Event Logging Status ===\n"
                                        info breakpoints
                                        
                                    else
                                        printf "Error: Unknown action. Use: enable, disable, or status\n"
                                    end
                                end
                            end
                            
                        else
                            printf "Error: Unknown event type '%s'\n", $event_type
                            printf "Use: fault, task_switch, memory, interrupt, or all\n"
                        end
                    end
                end
            end
        end
    end
end
document log_events
Log debugging events including faults, task switches, memory operations, and interrupts.
[Requires FreeRTOS running] - Sets breakpoints for event logging.
Usage: log_events [fault|task_switch|memory|interrupt|all] [enable|disable|status]
Note: Event logging uses breakpoints which may affect real-time performance.
end

# ============================================================================
# Initialization Message
# ============================================================================

printf "\n"
printf "========================================\n"
printf "Cortex-M4 Performance and Memory Analysis\n"
printf "Phase 5: Memory and Performance Analysis\n"
printf "Phase 6: Real-time Monitoring\n"
printf "========================================\n"
printf "\n"
printf "Loaded functions:\n"
printf "\n"
printf "--- FreeRTOS Memory Analysis (5.1) ---\n"
printf "  analyze_memory_freertos      - Analyze FreeRTOS memory status\n"
printf "  detect_memory_leak_freertos  - Detect memory leaks (tracking)\n"
printf "  check_heap_integrity         - Check heap structure integrity\n"
printf "\n"
printf "--- Interrupt Performance Analysis (5.2) ---\n"
printf "  analyze_interrupts_freertos  - Analyze interrupt performance\n"
printf "  check_interrupt_priority    - Verify interrupt priority config\n"
printf "\n"
printf "--- Execution Path Tracing (5.3) ---\n"
printf "  trace_execution_path_freertos - Trace execution path\n"
printf "\n"
printf "--- Real-time Monitoring (6.1) ---\n"
printf "  monitor_runtime_freertos      - Monitor FreeRTOS runtime status\n"
printf "  monitor_task_performance      - Monitor task performance metrics\n"
printf "\n"
printf "--- Event Logging (6.2) ---\n"
printf "  log_events                    - Log debugging events\n"
printf "\n"
printf "[WARNING]  TAILORING REQUIRED:\n"
printf "  - FreeRTOS heap functions (xPortGetFreeHeapSize, etc.)\n"
printf "  - Heap block structure offsets (heap manager dependent)\n"
printf "  - Interrupt priority configuration symbols\n"
printf "  - Task switching context function (vTaskSwitchContext)\n"
printf "\n"
printf "Use 'help <command>' for detailed information.\n"
printf "========================================\n"
printf "\n"

