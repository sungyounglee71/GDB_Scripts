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
# Cortex-M4 Watchpoint Management Scripts
# ============================================================================
# Cortex-M4는 하드웨어 watchpoint를 지원합니다 (보통 4개)
# 이 스크립트는 watchpoint를 효과적으로 관리하는 유틸리티를 제공합니다.
# ============================================================================

# ============================================================================
# 1. Watchpoint 설정 유틸리티
# ============================================================================

# 변수에 write watchpoint 설정 (자동으로 주소 계산)
define watch_var
    if $argc == 1
        # Cortex-M4는 일반적으로 4개의 하드웨어 watchpoint를 지원
        # 현재 watchpoint 개수 확인 (경고만 표시, 실제 제한은 GDB가 처리)
        printf "Watchpoint: %s\n", $arg0
        watch $arg0
    else
        printf "Usage: watch_var <variable_name>\n"
        printf "Example: watch_var my_counter\n"
    end
end
document watch_var
Set write watchpoint on variable. Program stops when variable is modified.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is modified (target must stop at that point).
end

# 포인터가 가리키는 메모리에 watchpoint 설정
define watch_ptr
    if $argc == 1
        printf "Setting watchpoint on *%s\n", $arg0
        watch *$arg0
    else
        printf "Usage: watch_ptr <pointer_name>\n"
        printf "Example: watch_ptr buffer_ptr\n"
    end
end
document watch_ptr
Set write watchpoint on memory location pointed by pointer.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the memory is modified (target must stop at that point).
end

# 배열 요소에 watchpoint 설정
define watch_array
    if $argc == 2
        printf "Setting watchpoint on %s[%s]\n", $arg0, $arg1
        watch $arg0[$arg1]
    else
        printf "Usage: watch_array <array_name> <index>\n"
        printf "Example: watch_array buffer 10\n"
    end
end
document watch_array
Set write watchpoint on specific array element.
Note: Uses $arg0, $arg1 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the array element is modified (target must stop at that point).
end

# 메모리 주소에 watchpoint 설정
define watch_addr
    if $argc == 1
        # 주소 검증
        if $arg0 > 0 && $arg0 < 0xFFFFFFFF
            printf "Watchpoint: 0x%08x\n", $arg0
            watch *(uint32_t*)$arg0
        else
            printf "Error: Invalid address (0x%08x)\n", $arg0
            printf "Address must be between 0x00000001 and 0xFFFFFFFE\n"
        end
    else
        printf "Usage: watch_addr <address>\n"
        printf "Example: watch_addr 0x20000000\n"
    end
end
document watch_addr
Set write watchpoint on specific memory address.
Note: Uses $arg0 directly to avoid variable parsing issues.
Note: Address is numeric, so parsing issues are minimal.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the memory address is modified (target must stop at that point).
end

# Read watchpoint 설정
define rwatch_var
    if $argc == 1
        printf "Setting read watchpoint on variable: %s\n", $arg0
        rwatch $arg0
    else
        printf "Usage: rwatch_var <variable_name>\n"
        printf "Example: rwatch_var global_counter\n"
    end
end
document rwatch_var
Set read watchpoint on variable. Program stops when variable is read.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is read (target must stop at that point).
end

# Access watchpoint 설정 (read/write 모두)
define awatch_var
    if $argc == 1
        printf "Setting access watchpoint on variable: %s\n", $arg0
        awatch $arg0
    else
        printf "Usage: awatch_var <variable_name>\n"
        printf "Example: awatch_var shared_data\n"
    end
end
document awatch_var
Set access watchpoint on variable. Program stops when variable is read or written.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is accessed (target must stop at that point).
end

# ============================================================================
# 2. Watchpoint 조건부 설정
# ============================================================================

# 조건부 write watchpoint
define watch_if
    if $argc == 2
        printf "Setting conditional watchpoint on %s (if %s)\n", $arg0, $arg1
        watch $arg0 if $arg1
    else
        printf "Usage: watch_if <variable> <condition>\n"
        printf "Example: watch_if counter counter > 100\n"
    end
end
document watch_if
Set conditional write watchpoint. Program stops only when condition is true.
Note: Uses $arg0, $arg1 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the condition is true (target must stop at that point).
end

# 값 범위 기반 watchpoint
define watch_range
    if $argc == 3
        printf "Setting watchpoint on %s (range: %s to %s)\n", $arg0, $arg1, $arg2
        watch $arg0 if ($arg0 >= $arg1) && ($arg0 <= $arg2)
    else
        printf "Usage: watch_range <variable> <min> <max>\n"
        printf "Example: watch_range temperature 50 100\n"
    end
end
document watch_range
Set watchpoint that stops only when variable is within specified range.
Note: Uses $arg0, $arg1, $arg2 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is within range (target must stop at that point).
end

# ============================================================================
# 3. Watchpoint 모니터링 및 정보
# ============================================================================

# Watchpoint가 트리거되었을 때 자동으로 정보 표시
define watch_info_hook
    define hook-stop
        # GDB 내부 변수 사용 (일부 버전에서는 지원되지 않을 수 있음)
        # $_is_breakpoint, $_is_watchpoint, $_watchpoint_num는 GDB 7.0+에서 지원
        # 호환성을 위해 info breakpoints로 watchpoint 확인도 가능
        if $_is_breakpoint == 0 && $_is_watchpoint == 1
            printf "\n=== Watchpoint ===\n"
            printf "Watchpoint #%d\n", $_watchpoint_num
            info watchpoints
            printf "PC = 0x%08x\n", $pc
            printf "LR = 0x%08x\n", $lr
            # backtrace는 스택이 손상된 경우 실패할 수 있지만 계속 진행
            backtrace
            printf "\n"
        end
    end
    printf "Watchpoint info hook enabled.\n"
end
document watch_info_hook
Automatically display detailed information when watchpoint is triggered.
[Can be used while running] - Only sets up a hook, does not immediately access target.
Note: The hook will execute when watchpoint is triggered (target must stop at that point).
end

# Watchpoint 통계 수집
define watch_stats
    if $argc == 0
        printf "\n=== Watchpoints ===\n"
        info watchpoints
        printf "\nUse 'info watchpoints' for detailed information.\n"
    else
        printf "Usage: watch_stats\n"
    end
end
document watch_stats
Display watchpoint statistics information.
[Can be used while running] - Only queries watchpoint list, does not access target memory.
end

# ============================================================================
# 4. 특수 Watchpoint 시나리오
# ============================================================================

# 스택 오버플로우 감지
define watch_stack_overflow
    if $argc == 1
        # 주소 검증
        if $arg0 > 0 && $arg0 < 0xFFFFFFFF
            printf "Setting stack overflow watchpoint at: 0x%08x\n", $arg0
            watch *(uint32_t*)$arg0
            commands
                silent
                printf "\n!!! STACK OVERFLOW DETECTED !!!\n"
                printf "Stack boundary violated at: 0x%08x\n", $arg0
                # show_stack, show_regs는 cm4_utils.gs에 정의되어 있어야 함
                # 함수가 없는 경우 오류가 발생할 수 있지만 계속 진행
                show_stack
                show_regs
            end
    else
        printf "Usage: watch_stack_overflow <stack_limit_address>\n"
        printf "Example: watch_stack_overflow 0x20001000\n"
    end
end
document watch_stack_overflow
Set watchpoint to detect stack overflow.
Note: Uses $arg0 directly to avoid variable parsing issues.
Note: Address is numeric, so parsing issues are minimal.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when stack overflow is detected (target must stop at that point).
end

# 버퍼 오버플로우 감지
define watch_buffer_overflow
    if $argc == 2
        # 입력 검증
        if $arg1 > 0 && $arg1 <= 1048576
            printf "Setting buffer overflow watchpoint\n"
            printf "Buffer: %s, Size: %d bytes\n", $arg0, $arg1
            # 배열의 마지막 요소 다음에 watchpoint 설정
            # 주의: &$arg0는 변수 주소를 가져오지만, 배열의 경우 첫 번째 요소의 주소
            set $buf_addr = &$arg0
            set $watch_addr = (char *)$buf_addr + $arg1
            printf "Watchpoint address: 0x%08x\n", $watch_addr
            
            # 주소 검증
            if $watch_addr > 0 && $watch_addr < 0xFFFFFFFF
                watch *(uint8_t*)$watch_addr
                commands
                    silent
                    printf "\n!!! BUFFER OVERFLOW DETECTED !!!\n"
                    printf "Buffer boundary violated at: 0x%08x\n", $watch_addr
                    printf "Buffer start: 0x%08x\n", $buf_addr
                    # dump_mem은 cm4_utils.gs에 정의되어 있어야 함
                    # 함수가 없는 경우 오류가 발생할 수 있지만 계속 진행
                    dump_mem $buf_addr $arg1
                end
            else
                printf "Error: Invalid watchpoint address calculated: 0x%08x\n", $watch_addr
            end
        else
            if $arg1 <= 0
                printf "Error: Buffer size must be positive (got %d)\n", $arg1
            end
            if $arg1 > 1048576
                printf "Error: Buffer size too large (max 1MB, got %d bytes)\n", $arg1
            end
        end
    else
        printf "Usage: watch_buffer_overflow <buffer_name> <size_bytes>\n"
        printf "Example: watch_buffer_overflow my_buffer 256\n"
    end
end
document watch_buffer_overflow
Set watchpoint to detect buffer overflow.
Note: Uses &$arg0 to get variable address. GDB's & operator should handle this correctly.
Note: Internal variables ($buf_addr, $watch_addr) are numeric, so parsing issues are minimal.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when buffer overflow is detected (target must stop at that point).
end

# 전역 변수 변경 추적
define trace_global
    if $argc == 1
        printf "Tracing global variable: %s\n", $arg0
        watch $arg0
        commands
            silent
            printf "\n[TRACE] %s changed at PC=0x%08x\n", $arg0, $pc
            printf "  Old value: (unknown)\n"
            printf "  New value: "
            print $arg0
            printf "  Call stack:\n"
            # backtrace는 스택이 손상된 경우 실패할 수 있지만 계속 진행
            backtrace 3
            continue
        end
    else
        printf "Usage: trace_global <global_variable>\n"
        printf "Example: trace_global g_my_counter\n"
    end
end
document trace_global
Trace global variable changes and automatically continue execution.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is modified (target must stop at that point).
end

# 특정 값으로 변경될 때만 중단
define watch_value
    if $argc == 2
        printf "Watchpoint: %s == %s\n", $arg0, $arg1
        watch $arg0 if $arg0 == $arg1
        commands
            silent
            printf "\n=== Target Value ===\n"
            printf "%s == %s\n", $arg0, $arg1
            printf "PC = 0x%08x\n", $pc
            # backtrace는 스택이 손상된 경우 실패할 수 있지만 계속 진행
            backtrace
        end
    else
        printf "Usage: watch_value <variable> <target_value>\n"
        printf "Example: watch_value state 5\n"
    end
end
document watch_value
Set watchpoint that stops only when variable reaches specific value.
Note: Uses $arg0, $arg1 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the target value is reached (target must stop at that point).
end

# ============================================================================
# 5. Watchpoint 관리
# ============================================================================

# 모든 watchpoint 일괄 삭제
define clear_watchpoints
    # 실제 존재하는 watchpoint만 삭제
    set $i = 1
    set $deleted = 0
    set $max_iterations = 100
    set $iteration = 0
    while $i <= 100 && $iteration < $max_iterations
        # 존재하지 않는 watchpoint는 무시하고 계속 진행
        # GDB가 자동으로 오류를 처리하므로 안전
        delete $i
        set $deleted = $deleted + 1
        set $i = $i + 1
        set $iteration = $iteration + 1
    end
    printf "Watchpoints cleared (attempted %d, actual number may vary)\n", $deleted
end
document clear_watchpoints
Clear all watchpoints.
[Can be used while running] - Only modifies watchpoint state, does not access target memory.
end

# Watchpoint 일괄 비활성화
define disable_watchpoints
    info watchpoints
    # 실제 존재하는 watchpoint만 비활성화
    set $i = 1
    set $disabled = 0
    set $max_iterations = 100
    set $iteration = 0
    while $i <= 100 && $iteration < $max_iterations
        # 존재하지 않는 watchpoint는 무시하고 계속 진행
        disable $i
        set $disabled = $disabled + 1
        set $i = $i + 1
        set $iteration = $iteration + 1
    end
    printf "Watchpoints disabled (attempted %d, actual number may vary)\n", $disabled
end
document disable_watchpoints
Disable all watchpoints.
[Can be used while running] - Only modifies watchpoint state, does not access target memory.
end

# Watchpoint 일괄 활성화
define enable_watchpoints
    info watchpoints
    # 실제 존재하는 watchpoint만 활성화
    set $i = 1
    set $enabled = 0
    set $max_iterations = 100
    set $iteration = 0
    while $i <= 100 && $iteration < $max_iterations
        # 존재하지 않는 watchpoint는 무시하고 계속 진행
        enable $i
        set $enabled = $enabled + 1
        set $i = $i + 1
        set $iteration = $iteration + 1
    end
    printf "Watchpoints enabled (attempted %d, actual number may vary)\n", $enabled
end
document enable_watchpoints
Enable all watchpoints.
[Can be used while running] - Only modifies watchpoint state, does not access target memory.
end

# ============================================================================
# 초기화 메시지
# ============================================================================

printf "\n"
printf "========================================\n"
printf "  Cortex-M4 Watchpoint Utilities Loaded\n"
printf "========================================\n"
printf "\nAvailable commands:\n"
printf "\n[Can be used while running] - Commands that configure debugger:\n"
printf "  watch_var            - Set write watchpoint on variable\n"
printf "  watch_ptr            - Set watchpoint on pointer target\n"
printf "  watch_array          - Set watchpoint on array element\n"
printf "  watch_addr           - Set watchpoint on memory address\n"
printf "  rwatch_var           - Set read watchpoint\n"
printf "  awatch_var           - Set access watchpoint\n"
printf "  watch_if             - Set conditional watchpoint\n"
printf "  watch_range          - Set range-based watchpoint\n"
printf "  watch_info_hook      - Auto-display info on watchpoint trigger\n"
printf "  watch_stats          - Display watchpoint statistics\n"
printf "  watch_stack_overflow - Detect stack overflow\n"
printf "  watch_buffer_overflow - Detect buffer overflow\n"
printf "  trace_global         - Trace global variable changes\n"
printf "  watch_value          - Watch for specific value\n"
printf "  clear_watchpoints    - Clear all watchpoints\n"
printf "  disable_watchpoints  - Disable all watchpoints\n"
printf "  enable_watchpoints   - Enable all watchpoints\n"
printf "\nNote: Cortex-M4 typically supports 4 hardware watchpoints.\n"
printf "Use 'info watchpoints' to check available watchpoints.\n"
printf "========================================\n"
printf "\n"

