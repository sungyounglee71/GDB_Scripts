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
# Cortex-M4 GDB Scripts - Target Configuration
# ============================================================================
# This file contains target-specific configuration that needs to be tailored
# for your specific hardware and software setup.
#
# IMPORTANT: Modify the values in this file to match your target system!
# ============================================================================

# ============================================================================
# 1. FreeRTOS Configuration
# ============================================================================

# FreeRTOS current task TCB symbol name
# Common names: pxCurrentTCB, pxRunningTask, etc.
# To find your symbol name:
#   (gdb) info address pxCurrentTCB
#   (gdb) grep -r "pxCurrentTCB" FreeRTOS/Source/
#   (gdb) grep "pxCurrentTCB" your_project.map
#
# IMPORTANT: Change the symbol name below to match your project!
# Then the script will automatically read the symbol address.
# If symbol doesn't exist, set $CONFIG_PXCURRENTTCB_ADDR = 0 manually
set $CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME = "pxCurrentTCB"

# FreeRTOS scheduler state function name
# Common names: xTaskGetSchedulerState
set $CONFIG_FREERTOS_SCHEDULER_STATE_FUNC = "xTaskGetSchedulerState"

# Auto-detect pxCurrentTCB address (will be set below)
# If symbol doesn't exist, this will remain 0 and you need to set it manually
set $CONFIG_PXCURRENTTCB_ADDR = 0

# FreeRTOS TCB structure offsets
# WARNING: These offsets vary by FreeRTOS version!
# To find correct offsets for your FreeRTOS version:
#   (gdb) ptype /o tskTCB
#   Check FreeRTOS source: tasks.c -> tskTCB structure definition
#
# User-provided TCB structure layout:
#   0:   volatile StackType_t *pxTopOfStack (4 bytes)
#   4:   xMPU_SETTINGS xMPUSettings (72 bytes)
#   76:  ListItem_t xStateListItem (16 bytes)
#   92:  ListItem_t xEventListItem (16 bytes)
#   108: UBaseType_t uxPriority (4 bytes)
#   112: StackType_t *pxStack (4 bytes)
#   116: char pcTaskName[16] (16 bytes) - NOTE: This is an array, not a pointer!
#   132: StackType_t *pxEndOfStack (4 bytes)
#   ... (more fields)
#
# Calculated offsets:
set $CONFIG_TCB_OFFSET_PXTOP_OF_STACK = 0
# User-provided: offset 108
set $CONFIG_TCB_OFFSET_UXPRIORITY = 108
# uxBasePriority offset (if configUSE_MUTEXES is enabled and priority inheritance is used)
# Set to 0 if not available
# To find: (gdb) ptype /o tskTCB
set $CONFIG_TCB_OFFSET_UXBASEPRIORITY = 0
# User-provided: offset 116 (array, not pointer!)
set $CONFIG_TCB_OFFSET_PCTASKNAME = 116
# pxStack field offset
set $CONFIG_TCB_OFFSET_PXSTACK = 112
# pxEndOfStack field offset
set $CONFIG_TCB_OFFSET_PXENDOFSTACK = 132
# xStateListItem offset (after xMPUSettings: 4 + 72)
set $CONFIG_TCB_OFFSET_XSTATELISTITEM = 76
# xEventListItem offset (after xStateListItem: 76 + 16)
set $CONFIG_TCB_OFFSET_XEVENTLISTITEM = 92
# ulRunTimeCounter offset (if configGENERATE_RUN_TIME_STATS is enabled)
# NOTE: This field only exists if configGENERATE_RUN_TIME_STATS == 1
# To find the offset: (gdb) ptype /o tskTCB
# Common offset: after pxEndOfStack (132 + 4 = 136) or later
# Set to 0 if runtime stats are not enabled
# User-provided offset for target system: 168
set $CONFIG_TCB_OFFSET_ULRUNTIMECOUNTER = 168

# FreeRTOS configuration flags
# Set to 1 if configUSE_TRACE_FACILITY is enabled in FreeRTOSConfig.h
# Set to 0 if disabled (task names will not be available)
set $CONFIG_FREERTOS_USE_TRACE_FACILITY = 1

# Maximum number of tasks to collect and display
# Default: 200 (safety limit to prevent excessive memory usage)
set $CONFIG_SHOW_TASKS_MAX_TASKS = 200

# Cached addresses for show_tasks performance optimization
# These are auto-populated on first use and cached for subsequent calls
set $CONFIG_ULTOTALRUNTIME_ADDR = 0
set $CONFIG_XDELAYEDTASKLIST1_ADDR = 0
set $CONFIG_XDELAYEDTASKLIST2_ADDR = 0
set $CONFIG_XSUSPENDEDTASKLIST_ADDR = 0
set $CONFIG_XPENDINGREADYLIST_ADDR = 0
set $CONFIG_XTASKSWAITINGTERMINATION_ADDR = 0

# ============================================================================
# 2. Linker Script Symbols
# ============================================================================

# Stack end address symbol name
# Common names: _estack, __stack_end__, __StackTop, __stack, _stack_end
# To find your symbol name:
#   Check your linker script (.ld file) for stack-related symbols
#   (gdb) info address _estack
#   (gdb) print &_estack
#   (gdb) grep -i "stack\|_estack\|__stack" your_linker_script.ld
#
# IMPORTANT: Change the symbol name below to match your linker script!
set $CONFIG_STACK_END_SYMBOL_NAME = "_estack"

# Auto-detect stack end address (will be set below)
# If symbol doesn't exist, this will remain 0 and you need to set it manually
set $CONFIG_ESTACK_ADDR = 0

# ============================================================================
# 3. Memory Layout Configuration
# ============================================================================

# Flash memory address range
# User-provided: 0x20000000 ~ 0x20100000
# NOTE: This is unusual - typical Cortex-M4 Flash is at 0x08000000
# If this is incorrect, please verify with your MCU datasheet
set $CONFIG_FLASH_START = 0x20000000
set $CONFIG_FLASH_END = 0x20100000

# SRAM memory address range
# User-provided: 0x200D0000 ~ 0x20100000
# NOTE: This overlaps with Flash range above - please verify!
set $CONFIG_SRAM_START = 0x200D0000
set $CONFIG_SRAM_END = 0x20100000

# Peripheral memory address range
# User-provided: >= 0x40000000
# NOTE: Using 0x40000000 as start, 0x60000000 as end (typical Cortex-M4 range)
# If your peripheral range is different, adjust below
set $CONFIG_PERIPHERAL_START = 0x40000000
set $CONFIG_PERIPHERAL_END = 0x60000000

# ============================================================================
# 4. Helper Functions for Configuration
# ============================================================================

# Initialize configuration (try to read symbol addresses)
# This function attempts to read the symbol addresses based on symbol names
# If symbols don't exist, addresses will remain 0
define init_config
    printf "[INFO]  Initializing configuration...\n"
    
    # Try to read pxCurrentTCB address
    # Note: GDB doesn't support dynamic symbol name resolution, so we need
    # to manually update the symbol name in this file and reload
    # For now, we'll try the default name
    set $CONFIG_PXCURRENTTCB_ADDR = 0
    printf "Attempting to read %s address...\n", $CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME
    # We can't dynamically use variable as symbol name, so user must update
    # the actual symbol reference below based on CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME
    # For now, try default:
    # Update this line!
    # set $CONFIG_PXCURRENTTCB_ADDR = &pxCurrentTCB
    
    # Try to read stack end address
    set $CONFIG_ESTACK_ADDR = 0
    printf "Attempting to read %s address...\n", $CONFIG_STACK_END_SYMBOL_NAME
    # We can't dynamically use variable as symbol name, so user must update
    # the actual symbol reference below based on CONFIG_STACK_END_SYMBOL_NAME
    # For now, try default:
    # Update this line!
    # set $CONFIG_ESTACK_ADDR = &_estack
    
    printf "[INFO]  Configuration initialization complete.\n"
    printf "[INFO]  If addresses are 0, manually set them using:\n"
    printf "        set $CONFIG_PXCURRENTTCB_ADDR = &<your_symbol_name>\n"
    printf "        set $CONFIG_ESTACK_ADDR = &<your_stack_symbol_name>\n"
    printf "\n"
end

# Display current configuration
define show_config
    printf "\n=== GDB Script Configuration ===\n"
    printf "\n--- FreeRTOS Configuration ---\n"
    printf "Current TCB Symbol Name: %s\n", $CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME
    printf "Current TCB Symbol Addr: 0x%08x\n", $CONFIG_PXCURRENTTCB_ADDR
    printf "Scheduler State Func: %s\n", $CONFIG_FREERTOS_SCHEDULER_STATE_FUNC
    printf "TCB Offsets:\n"
    printf "  pxTopOfStack: %d\n", $CONFIG_TCB_OFFSET_PXTOP_OF_STACK
    printf "  uxPriority: %d\n", $CONFIG_TCB_OFFSET_UXPRIORITY
    printf "  pcTaskName: %d\n", $CONFIG_TCB_OFFSET_PCTASKNAME
    printf "Trace Facility Enabled: %d\n", $CONFIG_FREERTOS_USE_TRACE_FACILITY
    printf "\n--- Linker Script Symbols ---\n"
    printf "Stack End Symbol Name: %s\n", $CONFIG_STACK_END_SYMBOL_NAME
    printf "Stack End Symbol Addr: 0x%08x\n", $CONFIG_ESTACK_ADDR
    printf "\n--- Memory Layout ---\n"
    printf "Flash: 0x%08x - 0x%08x\n", $CONFIG_FLASH_START, $CONFIG_FLASH_END
    printf "SRAM: 0x%08x - 0x%08x\n", $CONFIG_SRAM_START, $CONFIG_SRAM_END
    printf "Peripheral: 0x%08x - 0x%08x\n", $CONFIG_PERIPHERAL_START, $CONFIG_PERIPHERAL_END
    printf "\n"
end

# Verify configuration (check if symbols exist)
define verify_config
    printf "\n=== Configuration Verification ===\n"
    
    # Check FreeRTOS symbol
    printf "\n--- FreeRTOS Symbol Check ---\n"
    printf "Checking for %s...\n", $CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME
    info address $CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME
    
    # Check stack end symbol
    printf "\n--- Stack End Symbol Check ---\n"
    printf "Checking for %s...\n", $CONFIG_STACK_END_SYMBOL_NAME
    info address $CONFIG_STACK_END_SYMBOL_NAME
    
    printf "\n[INFO]  If symbols are not found:\n"
    printf "  1. Update symbol names in cm4_config.gs\n"
    printf "  2. Manually set addresses:\n"
    printf "     set $CONFIG_PXCURRENTTCB_ADDR = &<your_symbol>\n"
    printf "     set $CONFIG_ESTACK_ADDR = &<your_stack_symbol>\n"
    printf "\n"
end

# ============================================================================
# Auto-initialize symbol addresses (if symbols exist)
# ============================================================================
# NOTE: GDB doesn't support dynamic symbol name resolution from variables.
# Therefore, you need to manually update the lines below based on
# CONFIG_FREERTOS_CURRENT_TCB_SYMBOL_NAME and CONFIG_STACK_END_SYMBOL_NAME
#
# IMPORTANT: Update the symbol names below to match your project!
# If your project uses different symbol names, modify the lines below:
#
# Example 1: If your project uses "pxRunningTask" instead of "pxCurrentTCB":
#   Change: set $CONFIG_PXCURRENTTCB_ADDR = &pxCurrentTCB
#   To:     set $CONFIG_PXCURRENTTCB_ADDR = &pxRunningTask
#
# Example 2: If your linker script uses "__StackTop" instead of "_estack":
#   Change: set $CONFIG_ESTACK_ADDR = &_estack
#   To:     set $CONFIG_ESTACK_ADDR = &__StackTop

# Try to read pxCurrentTCB (update symbol name if different!)
# Default: pxCurrentTCB (most common)
# If symbol doesn't exist, this will cause an error - ignore it and set manually
set $CONFIG_PXCURRENTTCB_ADDR = &pxCurrentTCB

# Try to read stack end symbol (update symbol name if different!)
# Default: _estack (most common)
# Alternatives: __stack_end__, __StackTop, __stack, _stack_end
# If symbol doesn't exist, this will cause an error - ignore it and set manually
set $CONFIG_ESTACK_ADDR = &_estack

# ============================================================================
# Configuration Loaded
# ============================================================================
printf "[INFO]  Target configuration loaded from cm4_config.gs\n"
printf "[INFO]  Use 'show_config' to display current configuration\n"
printf "[INFO]  Use 'verify_config' to verify symbol existence\n"
printf "[INFO]  Use 'init_config' to attempt auto-initialization\n"
printf "[WARNING]  IMPORTANT: Update symbol address lines above if symbols differ!\n"
printf "[WARNING]  Or manually set: set $CONFIG_PXCURRENTTCB_ADDR = &<symbol>\n"
printf "[WARNING]  Or manually set: set $CONFIG_ESTACK_ADDR = &<symbol>\n"
printf "\n"

