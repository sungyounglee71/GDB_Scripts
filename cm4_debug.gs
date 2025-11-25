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
# Cortex-M4 Advanced Debugging Scripts
# ============================================================================
# 고급 디버깅 기능을 위한 통합 스크립트
# ============================================================================

# ============================================================================
# 1. 자동 디버깅 환경 설정
# ============================================================================

# 디버깅 세션 시작 시 자동 설정
define init_debug
    printf "\n=== Debug Init ===\n"
    
    set print pretty on
    set print array on
    set print array-indexes on
    set print elements 0
    set print null-stop on
    set pagination off
    set confirm off
    set remotetimeout 5
    set mem inaccessible-by-default off
    
    info program
    info registers
    printf "Debug session ready\n"
end
document init_debug
Initialize debug session and apply default settings.
[Requires stopped target] - Reads registers and program information from the target.
end

# ============================================================================
# 2. 함수 호출 추적
# ============================================================================

# 함수 진입/탈출 추적
define trace_enter
    if $argc == 1
        # 함수 이름을 변수에 저장 (breakpoint commands 블록에서 사용하기 위해)
        # 주의: $arg0는 breakpoint commands 블록에서 직접 사용할 수 없으므로
        # 함수 이름을 출력하려면 다른 방법을 사용해야 함
        printf "Setting trace breakpoint on function: %s\n", $arg0
        # 주의: break를 사용하여 함수 진입 시마다 hold되도록 설정
        # tbreak는 한 번만 hit되면 삭제되므로 break를 사용해야 함
        break $arg0
        commands
            # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
            # silent 제거로 안정성 향상
            printf "\n[ENTER] Function entry at PC=0x%08x\n", $pc
            # 함수 이름은 breakpoint commands 블록에서 직접 얻기 어려우므로
            # PC 주소를 사용하고, 필요시 'info symbol $pc'로 함수 이름 확인 가능
            
            # 레지스터 출력 확장: 함수 인자 및 주요 레지스터 확인
            printf "  SP=0x%08x, LR=0x%08x, PC=0x%08x\n", $sp, $lr, $pc
            # 함수 인자 레지스터 (ARM calling convention: R0-R3)
            printf "  Arguments (R0-R3):\n"
            printf "    R0=0x%08x, R1=0x%08x, R2=0x%08x, R3=0x%08x\n", $r0, $r1, $r2, $r3
            # 보존 레지스터 (R4-R11) - 함수 내부에서 사용 가능
            printf "  Preserved registers (R4-R11):\n"
            printf "    R4=0x%08x, R5=0x%08x, R6=0x%08x, R7=0x%08x\n", $r4, $r5, $r6, $r7
            printf "    R8=0x%08x, R9=0x%08x, R10=0x%08x, R11=0x%08x\n", $r8, $r9, $r10, $r11
            
            # Backtrace: 호출 경로 추적 (스택이 손상된 경우 실패할 수 있지만 계속 진행)
            backtrace
            
            # 주의: 함수 진입 직후에는 info args가 실패할 수 있으므로 제거
            # 인자가 필요한 경우 함수 내부에서 breakpoint를 별도로 설정하세요
            # 
            # 주의: continue를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # continue를 제거하고 사용자가 수동으로 continue하도록 변경
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # continue
        end
        printf "Trace breakpoint set. Use 'continue' manually after breakpoint hits.\n"
    else
        printf "Usage: trace_enter <function_name>\n"
        printf "Example: trace_enter my_function\n"
    end
end
document trace_enter
Automatically output information on function entry.
Output includes:
  - Function entry point (PC, SP, LR)
  - Function arguments (R0-R3, ARM calling convention)
  - Preserved registers (R4-R11)
  - Call stack (backtrace)
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the function is called (target must stop at that point).
Note: Backtrace may fail if stack is corrupted, but execution will continue.
WARNING: 
  - 'silent' removed for stability (causes GDB server communication issues)
  - 'continue' removed for stability (causes GDB server communication issues)
  - Use 'continue' manually after breakpoint hits
  - Function name can be checked with 'info symbol $pc' when breakpoint hits
end

# 함수 반환값 추적
define trace_return
    if $argc == 1
        printf "Setting trace breakpoint for function return: %s\n", $arg0
        # 주의: 함수 리턴 지점을 추적하기 위해 함수 진입 시 breakpoint 설정
        # 함수 진입 시 breakpoint가 hit되면, 사용자가 수동으로 'finish'를 실행하여
        # 함수 종료 지점까지 실행하고 리턴 값을 확인할 수 있습니다
        # 주의: break를 사용하여 함수 진입 시마다 hold되도록 설정
        # tbreak는 한 번만 hit되면 삭제되므로 break를 사용해야 함
        break $arg0
        commands
            # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
            # silent 제거로 안정성 향상
            printf "\n[RETURN] Function entry detected at PC=0x%08x\n", $pc
            # 함수 이름은 breakpoint commands 블록에서 직접 얻기 어려우므로
            # PC 주소를 사용하고, 필요시 'info symbol $pc'로 함수 이름 확인 가능
            printf "  SP=0x%08x, LR=0x%08x\n", $sp, $lr
            # 주의: finish를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # finish를 제거하고 사용자가 수동으로 finish하도록 변경
            # 자동으로 함수 종료까지 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # finish
            # 주의: continue를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # continue를 제거하고 사용자가 수동으로 continue하도록 변경
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # continue
        end
        printf "Trace breakpoint set at function entry.\n"
        printf "Usage: When breakpoint hits, use 'finish' to execute until function return.\n"
        printf "       Then check return value with 'print $r0'.\n"
        printf "       Finally use 'continue' to resume execution.\n"
    else
        printf "Usage: trace_return <function_name>\n"
        printf "Example: trace_return my_function\n"
    end
end
document trace_return
Output return value when function returns.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Breakpoints can be set while target is running.
Note: Breakpoint is set at function entry. When breakpoint hits:
  1. Use 'finish' to execute until function return
  2. Check return value with 'print $r0'
  3. Use 'continue' to resume execution
WARNING:
  - 'finish' removed from commands block for stability (causes GDB server communication issues)
  - 'continue' removed for stability (causes GDB server communication issues)
  - Use 'finish' then 'continue' manually after breakpoint hits
  - Function name can be checked with 'info symbol $pc' when breakpoint hits
  - Breakpoint will remain active for all function calls (not temporary)
end

# ============================================================================
# 3. 메모리 누수 및 손상 감지
# ============================================================================

# 할당된 메모리 영역 보호
define protect_memory
    if $argc == 2
        # 주의: $arg0, $arg1을 직접 사용하여 변수 파싱 문제 방지
        printf "Protecting memory region: 0x%08x - 0x%08x\n", $arg0, $arg1
        # 메모리 영역의 경계에 watchpoint 설정
        # 주의: 주소는 숫자 값이므로 $arg0, $arg1 직접 사용 가능
        watch *(uint32_t*)$arg0
        commands
            silent
            printf "\n!!! MEMORY PROTECTION VIOLATION !!!\n"
            printf "Protected region start (0x%08x) was modified!\n", $arg0
            # show_regs는 cm4_utils.gs에서 정의됨 (안전하게 호출)
            show_regs
            backtrace
            # 주의: continue를 제거하면 watchpoint 발생 시 프로그램이 멈춤
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요
            # continue
        end
        watch *(uint32_t*)$arg1
        commands
            silent
            printf "\n!!! MEMORY PROTECTION VIOLATION !!!\n"
            printf "Protected region end (0x%08x) was modified!\n", $arg1
            show_regs
            backtrace
            # 주의: continue를 제거하면 watchpoint 발생 시 프로그램이 멈춤
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요
            # continue
        end
    else
        printf "Usage: protect_memory <start_addr> <end_addr>\n"
        printf "Example: protect_memory 0x20000000 0x20001000\n"
    end
end
document protect_memory
Set watchpoints to protect memory region.
Note: Uses $arg0, $arg1 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when memory is modified (target must stop at that point).
end

# ============================================================================
# 4. 타임아웃 및 루프 감지
# ============================================================================

# 무한 루프 감지
define detect_loop
    if $argc == 1
        # 변수 초기화 (breakpoint 설정 전에 수행)
        set $loop_count = 0
        # 일반 breakpoint 사용 (루프 감지 후 중단하기 위해)
        break $arg0
        commands
            silent
            set $loop_count = $loop_count + 1
            if $loop_count > 1000
                printf "\n!!! POSSIBLE INFINITE LOOP DETECTED !!!\n"
                printf "Location: %s\n", $arg0
                printf "Loop count: %d\n", $loop_count
                show_regs
                backtrace
                # 루프 감지 후 중단 (breakpoint는 유지하여 사용자가 분석 가능)
                set $loop_count = 0
                # breakpoint를 비활성화하여 무한 루프 방지
                disable $bpnum
            else
                continue
            end
        end
        printf "Loop detection enabled for: %s (max 1000 iterations)\n", $arg0
    else
        printf "Usage: detect_loop <location>\n"
        printf "Example: detect_loop main_loop\n"
    end
end
document detect_loop
Detect infinite loops. Warns if specified location is repeated more than 1000 times.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the location is reached (target must stop at that point).
end

# ============================================================================
# 5. 변수 변경 히스토리 추적
# ============================================================================

# 변수 변경 히스토리 (간단한 버전)
define watch_history
    if $argc == 1
        printf "Tracking history of: %s\n", $arg0
        watch $arg0
        commands
            silent
            printf "[HISTORY] %s changed at PC=0x%08x\n", $arg0, $pc
            printf "  Value: "
            print $arg0
            printf "  From: "
            # info frame은 스택이 손상된 경우 실패할 수 있으므로 안전하게 처리
            # GDB에는 try-catch가 없으므로, 출력만 시도 (실패해도 계속 진행)
            info frame
            continue
        end
    else
        printf "Usage: watch_history <variable>\n"
        printf "Example: watch_history counter\n"
    end
end
document watch_history
Track variable change history (automatically continues execution).
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Watchpoints can be set while target is running.
Note: The watchpoint will trigger when the variable is modified (target must stop at that point).
end

# ============================================================================
# 6. 인터럽트 컨텍스트 분석
# ============================================================================

# 인터럽트 핸들러 실행 시간 측정 (간단한 버전)
define measure_handler
    if $argc == 1
        printf "Setting trace breakpoint for handler: %s\n", $arg0
        # tbreak를 사용하여 한 번만 실행 (인터럽트가 자주 발생하는 경우 무한 루프 방지)
        tbreak $arg0
        commands
            # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
            # silent 제거로 안정성 향상
            set $handler_start = $pc
            printf "\n[HANDLER] Handler started at PC=0x%08x\n", $pc
            # 함수 이름은 breakpoint commands 블록에서 직접 얻기 어려우므로
            # PC 주소를 사용하고, 필요시 'info symbol $pc'로 함수 이름 확인 가능
            # 주의: finish를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # finish를 제거하고 사용자가 수동으로 finish하도록 변경
            # 자동으로 함수 종료까지 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # finish
            printf "[HANDLER] Handler finished\n"
            # 주의: 실제 시간 측정은 하드웨어 타이머가 필요합니다
            # 주의: continue를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # continue를 제거하고 사용자가 수동으로 continue하도록 변경
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # continue
        end
        printf "Trace breakpoint set. Use 'finish' then 'continue' manually after breakpoint hits.\n"
    else
        printf "Usage: measure_handler <handler_name>\n"
        printf "Example: measure_handler SysTick_Handler\n"
    end
end
document measure_handler
Track interrupt handler execution.
Note: Uses $arg0 directly to avoid variable parsing issues.
[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the handler is called (target must stop at that point).
WARNING:
  - 'silent' removed for stability (causes GDB server communication issues)
  - 'finish' removed from commands block for stability (causes GDB server communication issues)
  - 'continue' removed for stability (causes GDB server communication issues)
  - Use 'finish' then 'continue' manually after breakpoint hits
  - Handler name can be checked with 'info symbol $pc' when breakpoint hits
end

# ============================================================================
# 7. 레지스터 변경 추적
# ============================================================================

# 특정 레지스터 변경 추적 (함수 범위)
define trace_register
    if $argc == 2
        # trace_register <register> <function>
        # 주의: $arg0, $arg1을 직접 사용하여 변수 파싱 문제 방지
        printf "Tracing register %s in function: %s\n", $arg0, $arg1
        
        # 함수 진입 시 초기 레지스터 값 저장
        # 주의: 함수 이름은 $arg1을 직접 사용 (변수에 저장하면 파싱 문제 발생 가능)
        break $arg1
        commands
            # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
            # silent 제거로 안정성 향상
            # 주의: GDB는 동적 변수 참조($$reg_name)를 지원하지 않음
            # 대신 사용자에게 직접 명령어를 안내하거나, 주요 레지스터만 조건문으로 처리
            printf "\n[TRACE] Function entered at PC=0x%08x\n", $pc
            # 함수 이름은 breakpoint commands 블록에서 직접 얻기 어려우므로
            # PC 주소를 사용하고, 필요시 'info symbol $pc'로 함수 이름 확인 가능
            printf "  Register %s value: Use 'print $%s' to check\n", $arg0, $arg0
            printf "  SP=0x%08x, LR=0x%08x\n", $sp, $lr
            # 주의: continue를 breakpoint commands 블록에서 사용하면
            # GDB 서버 통신 문제가 발생할 수 있음
            # continue를 제거하고 사용자가 수동으로 continue하도록 변경
            # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
            # continue
        end
        
        # 함수 종료 시 레지스터 값 확인을 위한 별도 breakpoint
        # finish 명령어를 breakpoint commands 안에서 사용하는 것은 위험하므로
        # 함수 종료는 trace_return 함수를 사용하거나 수동으로 확인
        printf "Register entry tracking enabled.\n"
        printf "Use 'continue' manually after breakpoint hits.\n"
        printf "To track exit value, use: trace_return %s\n", $arg1
        printf "Or manually check: 'finish' then 'print $%s'\n", $arg0
    else
        if $argc == 3
            # trace_register <register> <start_addr> <end_addr> - 주소 범위에서 추적
            # 주의: $arg0, $arg1, $arg2를 직접 사용하여 변수 파싱 문제 방지
            printf "Tracing register %s in address range: 0x%08x - 0x%08x\n", \
                $arg0, $arg1, $arg2
            
            # 주소 범위에 breakpoint 설정 (조건부)
            # 주의: 주소는 숫자 값이므로 변수 사용 가능 ($arg1, $arg2)
            break *$arg1
            commands
                # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
                # silent 제거로 안정성 향상
                # 주의: GDB는 동적 변수 참조($$reg_name)를 지원하지 않음
                # 대신 사용자에게 직접 명령어를 안내
                printf "\n[TRACE] Range start (0x%08x) reached at PC=0x%08x\n", $arg1, $pc
                printf "  Register %s value: Use 'print $%s' to check\n", $arg0, $arg0
                # 주의: continue를 breakpoint commands 블록에서 사용하면
                # GDB 서버 통신 문제가 발생할 수 있음
                # continue를 제거하고 사용자가 수동으로 continue하도록 변경
                # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
                # continue
            end
            
            break *$arg2
            commands
                # 주의: silent를 사용하면 GDB 서버 통신 문제가 발생할 수 있음
                # silent 제거로 안정성 향상
                # 주의: GDB는 동적 변수 참조($$reg_name)를 지원하지 않음
                # 대신 사용자에게 직접 명령어를 안내
                printf "\n[TRACE] Range end (0x%08x) reached at PC=0x%08x\n", $arg2, $pc
                printf "  Register %s value: Use 'print $%s' to check\n", $arg0, $arg0
                printf "  Compare with start value to detect changes\n"
                # 주의: continue를 breakpoint commands 블록에서 사용하면
                # GDB 서버 통신 문제가 발생할 수 있음
                # continue를 제거하고 사용자가 수동으로 continue하도록 변경
                # 자동으로 계속 실행하려면 아래 주석을 해제하세요 (안정성 문제 가능)
                # continue
            end
            
            printf "Register tracing enabled for address range.\n"
            printf "Use 'continue' manually after each breakpoint hits.\n"
        else
            if $argc == 1
                # trace_register <register> - 현재 위치에서 추적 가이드
                # 주의: $arg0을 직접 사용하여 변수 파싱 문제 방지
                printf "Register tracing guide for: %s\n", $arg0
                printf "\nGDB cannot directly watch register changes.\n"
                printf "Use one of these methods:\n"
                printf "  1. trace_register %s <function> - Track in function\n", $arg0
                printf "  2. trace_register %s <start> <end> - Track in address range\n", $arg0
                printf "  3. Use step mode: 'step' and check with 'print $%s'\n", $arg0
                printf "  4. Set conditional breakpoint: 'break main if $%s == 0x1234'\n", $arg0
            else
                printf "Usage: trace_register <register> [function|start_addr end_addr]\n"
                printf "  Example: trace_register r0 my_function\n"
                printf "  Example: trace_register r0 0x08000000 0x08001000\n"
                printf "  Example: trace_register sp\n"
                printf "This function provides practical alternatives for register tracking.\n"
            end
        end
    end
end
document trace_register
Trace register changes in a function or address range.
Note: GDB cannot directly watch register changes.
Note: This function uses $arg0, $arg1, $arg2 directly to avoid variable parsing issues.
Note: Dynamic variable references ($$reg_name) are not supported by GDB.
[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the function/address is reached (target must stop at that point).
WARNING:
  - 'silent' removed for stability (causes GDB server communication issues)
  - 'continue' removed for stability (causes GDB server communication issues)
  - Use 'continue' manually after breakpoint hits
  - Function name can be checked with 'info symbol $pc' when breakpoint hits
Usage:
  trace_register <register> <function>    - Track register in function (entry)
  trace_register <register> <start> <end> - Track register in address range
  trace_register <register>              - Show usage guide
Example: trace_register r0 my_function
Example: trace_register r0 0x08000000 0x08001000
Note: At breakpoints, use 'print $<register>' to check actual register value.
end

# ============================================================================
# 8. 메모리 패턴 검증
# ============================================================================

# 메모리 영역이 특정 패턴인지 확인
define verify_pattern
    if $argc == 3
        set $addr = $arg0
        set $size = $arg1
        set $pattern = $arg2
        
        # 입력 검증
        if $size > 0 && $size <= 1048576
            # 주소 정렬 및 크기 계산 (4바이트 단위로 검증)
            set $end = (char *)$addr + $size
            set $errors = 0
            set $checked = 0
            set $max_iterations = ($size + 3) / 4
            set $iteration = 0
            
            printf "Verifying memory pattern...\n"
            printf "  Address: 0x%08x\n", $addr
            printf "  Size: %d bytes (%d words)\n", $size, $max_iterations
            printf "  Expected pattern: 0x%08x\n", $pattern
            
            # 무한 루프 방지를 위한 최대 반복 횟수 제한
            set $verify_pattern_loop_exit = 0
            while $addr < $end && $iteration < $max_iterations && $verify_pattern_loop_exit == 0
                # 메모리 접근 오류 방지 (GDB가 자동으로 처리하지만 안전장치)
                set $iteration = $iteration + 1
                set $checked = $checked + 1
                
                # 메모리 읽기 시도 (접근 불가능한 영역이면 오류 발생 가능)
                set $value = *(uint32_t*)$addr
                if $value != $pattern
                    printf "  ERROR at 0x%08x: expected 0x%08x, got 0x%08x\n", \
                        $addr, $pattern, $value
                    set $errors = $errors + 1
                    # 오류가 너무 많으면 중단 (메모리 접근 오류 가능성)
                    if $errors > 100
                        printf "  Too many errors (>100), stopping verification\n"
                        set $verify_pattern_loop_exit = 1
                    end
                end
                
                if $verify_pattern_loop_exit == 0
                    set $addr = (char *)$addr + 4
                end
            end
            
            # 루프가 정상 종료되었는지 확인
            if $iteration >= $max_iterations && $addr < $end
                printf "  WARNING: Maximum iterations reached, verification may be incomplete\n"
            end
            
            if $errors == 0
                printf "  Verification PASSED (%d words checked)\n", $checked
            else
                printf "  Verification FAILED: %d errors out of %d words checked\n", $errors, $checked
            end
        else
            # 입력 검증 실패
            if $size <= 0
                printf "Error: Size must be positive (got %d)\n", $size
            end
            if $size > 1048576
                printf "Error: Size too large (max 1MB, got %d bytes)\n", $size
            end
        end
    else
        printf "Usage: verify_pattern <addr> <size> <pattern>\n"
        printf "Example: verify_pattern 0x20000000 1024 0xDEADBEEF\n"
    end
end
document verify_pattern
Verify if memory region matches specific pattern.
Note: Uses internal variables for loop iteration (required for address increment).
Note: Input values ($arg0, $arg1, $arg2) are numeric, so parsing issues are minimal.
[Requires stopped target] - Reads memory from the target to verify patterns.
end

# ============================================================================
# 9. 통합 디버깅 명령어
# ============================================================================

# 빠른 상태 확인
define quick_status
    printf "\n=== Status ===\n"
    
    # 레지스터 정보 (항상 안전하게 읽을 수 있음)
    printf "PC = 0x%08x  SP = 0x%08x  LR = 0x%08x\n", $pc, $sp, $lr
    
    # 프로그램 실행 상태 확인
    printf "Program status: "
    info program
    printf "\n"
    
    # 현재 프레임 정보 (스택이 손상된 경우 실패할 수 있음)
    printf "Current function: "
    # info frame은 실패할 수 있으므로 안전하게 처리
    # GDB에는 try-catch가 없으므로 그냥 실행 (실패해도 계속 진행)
    info frame
    
    # Breakpoint 정보
    printf "\nActive breakpoints: "
    info breakpoints
end
document quick_status
Quickly check current status.
[Requires stopped target] - Reads registers and program information from the target.
end

# ============================================================================
# 초기화 메시지
# ============================================================================

printf "\n"
printf "========================================\n"
printf "  Cortex-M4 Advanced Debugging Loaded\n"
printf "========================================\n"
printf "\nAvailable commands:\n"
printf "\n[Requires stopped target] - Commands that read registers/memory:\n"
printf "  init_debug        - Initialize debug session\n"
printf "  verify_pattern    - Verify memory pattern\n"
printf "  quick_status      - Quick status check\n"
printf "\n[Can be used while running] - Commands that configure debugger:\n"
printf "  trace_enter       - Trace function entry\n"
printf "  trace_return      - Trace function return\n"
printf "  protect_memory     - Protect memory region\n"
printf "  detect_loop       - Detect infinite loops\n"
printf "  watch_history     - Track variable changes\n"
printf "  measure_handler   - Measure interrupt handler\n"
printf "  trace_register    - Trace register changes\n"
printf "\n========================================\n"
printf "\n"

