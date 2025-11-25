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
# Cortex-M4 GDB Utility Scripts
# ============================================================================
# ARM Cortex-M4 프로세서를 위한 유용한 GDB 스크립트 모음
# 사용법: (gdb) source cm4_utils.gs
# ============================================================================

# ============================================================================
# 1. 레지스터 모니터링 유틸리티
# ============================================================================

# 모든 ARM 레지스터를 읽기 쉽게 표시
define show_regs
    printf "\n=== Registers ===\n"
    info registers r0 r1 r2 r3 r4 r5 r6 r7 r8 r9 r10 r11 r12
    info registers sp lr pc
    info registers xpsr control basepri faultmask primask
end
document show_regs
Display all ARM registers grouped for easy reading.
[Requires stopped target] - Reads register values from the target.
end

# 레지스터를 16진수 형식으로 표시
define show_regs_hex
    printf "\n=== Registers ===\n"
    printf "R0=0x%08x R1=0x%08x R2=0x%08x R3=0x%08x\n", $r0, $r1, $r2, $r3
    printf "R4=0x%08x R5=0x%08x R6=0x%08x R7=0x%08x\n", $r4, $r5, $r6, $r7
    printf "R8=0x%08x R9=0x%08x R10=0x%08x R11=0x%08x\n", $r8, $r9, $r10, $r11
    printf "R12=0x%08x SP=0x%08x LR=0x%08x PC=0x%08x\n", $r12, $sp, $lr, $pc
    printf "XPSR=0x%08x CONTROL=0x%08x BASEPRI=0x%08x\n", $xpsr, $control, $basepri
    printf "FAULTMASK=0x%08x PRIMASK=0x%08x\n", $faultmask, $primask
end
document show_regs_hex
Display registers in hexadecimal format.
[Requires stopped target] - Reads register values from the target.
end

# 스택 포인터 및 스택 내용 확인
define show_stack
    printf "\n=== Stack ===\n"
    printf "SP=0x%08x\n", $sp
    printf "\nStack (hex):\n"
    x/16xw $sp
    printf "\nStack (dec):\n"
    x/16dw $sp
end
document show_stack
Display current stack pointer and stack contents.
[Requires stopped target] - Reads stack memory from the target.
end

# ============================================================================
# 2. Breakpoint 및 Watchpoint 유틸리티
# ============================================================================

# 하드웨어 breakpoint 설정 (Cortex-M4는 최대 6개 하드웨어 breakpoint 지원)
define hb
    if $argc == 1
        hbreak $arg0
    else
        printf "Usage: hb <location>\n"
        printf "Example: hb main\n"
    end
end
document hb
Set hardware breakpoint. Cortex-M4 supports up to 6 hardware breakpoints.
[Can be used while running] - Breakpoints can be set while target is running.
end

# 조건부 하드웨어 breakpoint 설정
define chb
    if $argc == 2
        hbreak $arg0 if $arg1
    else
        printf "Usage: chb <location> <condition>\n"
        printf "Example: chb critical_section r0 == 0x1234\n"
    end
end
document chb
Set conditional hardware breakpoint.
[Can be used while running] - Breakpoints can be set while target is running.
end

# 모든 breakpoint와 watchpoint 상태 표시
define show_bp
    printf "\n=== Breakpoints ===\n"
    info breakpoints
    printf "\n=== Watchpoints ===\n"
    info watchpoints
end
document show_bp
Display all breakpoints and watchpoints.
[Can be used while running] - Only queries breakpoint/watchpoint list, does not access target memory.
end

# breakpoint를 일괄 활성화/비활성화
define enable_all_bp
    # 실제 존재하는 breakpoint만 활성화
    set $i = 1
    set $enabled = 0
    set $max_iterations = 100
    set $iteration = 0
    while $i <= 100 && $iteration < $max_iterations
        # 존재하지 않는 breakpoint는 무시하고 계속 진행
        # GDB가 자동으로 오류를 처리하므로 안전
        enable $i
        set $enabled = $enabled + 1
        set $i = $i + 1
        set $iteration = $iteration + 1
    end
    printf "Breakpoints enabled (attempted %d, actual number may vary)\n", $enabled
end
document enable_all_bp
Enable all breakpoints (attempts to enable breakpoints 1-100).
Note: Non-existent breakpoints are automatically ignored.
[Can be used while running] - Only modifies breakpoint state, does not access target memory.
end

define disable_all_bp
    # 실제 존재하는 breakpoint만 비활성화
    set $i = 1
    set $disabled = 0
    set $max_iterations = 100
    set $iteration = 0
    while $i <= 100 && $iteration < $max_iterations
        # 존재하지 않는 breakpoint는 무시하고 계속 진행
        disable $i
        set $disabled = $disabled + 1
        set $i = $i + 1
        set $iteration = $iteration + 1
    end
    printf "Breakpoints disabled (attempted %d, actual number may vary)\n", $disabled
end
document disable_all_bp
Disable all breakpoints.
[Can be used while running] - Only modifies breakpoint state, does not access target memory.
end

# ============================================================================
# 3. 메모리 덤프 유틸리티
# ============================================================================

# 메모리 영역을 다양한 형식으로 덤프
define dump_mem
    if $argc == 2
        # 입력 검증
        if $arg1 > 0 && $arg1 <= 1048576
            # 내부 변수에 인자 값 저장 (가독성 향상)
            set $addr = $arg0
            set $bytes = $arg1
            
            # 크기 기반 자동 형식 선택 로직
            # 작은 크기(1-3바이트): byte (정밀도 필요)
            # 중간 크기(4-15바이트): halfword (효율성과 가독성 균형)
            # 큰 크기(16바이트 이상): word (최대 효율성)
            if $bytes < 4
                # Byte 형식: 1-3 바이트
                printf "\n=== Memory: 0x%08x (%d bytes) ===\n", $addr, $bytes
                eval "x/%dcb %u", $bytes, $addr
            else
                if $bytes < 16
                    # Halfword 형식: 4-15 바이트
                    # 주의: 정수 나눗셈으로 인한 바이트 누락 방지
                    set $count_h = $bytes / 2
                    set $remainder_h = $bytes % 2
                    printf "\n=== Memory: 0x%08x (%d bytes) ===\n", $addr, $bytes
                    eval "x/%dxh %u", $count_h, $addr
                    # 홀수 바이트인 경우 마지막 바이트 별도 표시
                    if $remainder_h == 1
                        set $last_addr = (char *)$addr + ($count_h * 2)
                        printf "Last byte:\n"
                        eval "x/1cb %u", $last_addr
                    end
                else
                    # Word 형식: 16 바이트 이상
                    # 주의: 정수 나눗셈으로 인한 바이트 누락 방지
                    # 4의 배수가 아닌 경우 나머지 바이트 처리
                    set $count_w = $bytes / 4
                    set $remainder = $bytes % 4
                    printf "\n=== Memory: 0x%08x (%d bytes) ===\n", $addr, $bytes
                    eval "x/%dxw %u", $count_w, $addr
                    # 나머지 바이트가 있는 경우 별도 표시
                    if $remainder > 0
                        set $remainder_addr = (char *)$addr + ($count_w * 4)
                        printf "Remaining (%d bytes):\n", $remainder
                        if $remainder < 4
                            # 1-3 바이트는 byte 형식으로
                            eval "x/%dcb %u", $remainder, $remainder_addr
                        else
                            # 4바이트는 word 형식으로 (이론적으로 도달 불가)
                            eval "x/1xw %u", $remainder_addr
                        end
                    end
                end
            end
        else
            # 입력 검증 실패
            if $arg1 <= 0
                printf "Error: Byte count must be positive (got %d)\n", $arg1
            end
            if $arg1 > 1048576
                printf "Error: Byte count too large (max 1MB, got %d bytes)\n", $arg1
            end
        end
    else
        printf "Usage: dump_mem <address> <byte_count>\n"
        printf "Example: dump_mem 0x20000000 64\n"
        printf "Range: 1-1048576 bytes\n"
    end
end
document dump_mem
Dump memory region in a single format optimized for the size.
[Requires stopped target] - Reads memory from the target.
Format is automatically selected based on size:
  - 1-3 bytes: Byte format (8-bit)
  - 4-15 bytes: Halfword format (16-bit)
  - 16+ bytes: Word format (32-bit)
This reduces memory read operations and improves readability.
Note: Uses internal variables ($addr, $bytes, $count_h, $count_w) for calculations.
Note: Uses 'eval' command to dynamically construct 'x' commands, avoiding $argN variable limitations.
end


# ============================================================================
# 4. System Control Block (SCB) 레지스터 표시
# ============================================================================

# SCB 레지스터 전체 표시 (현재 발생한 Fault에 해당하는 정보만 표시)
define show_scb
    # PSR 레지스터에서 IPSR 필드 추출 (비트 [8:0])
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    printf "\n=== SCB Registers ===\n"
    printf "Current IPSR (ISR_NUMBER) = %d\n", $isr_number
    
    # 기본 정보는 항상 표시
    set $icsr = *(uint32_t*)0xE000ED04
    printf "ICSR (0xE000ED04) = 0x%08x\n", $icsr
    printf "  VECTACTIVE = %d (Active exception number)\n", $icsr & 0x1FF
    printf "  VECTPENDING = %d (Pending exception number)\n", ($icsr >> 12) & 0x1FF
    
    # ISR_NUMBER에 따라 해당 Fault 정보만 표시
    if $isr_number == 3
        # HardFault
        printf "\nHardFault:\n"
        set $hfsr = *(uint32_t*)0xE000ED2C
        printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
        printf "  VECTTBL = %d (Vector table hard fault)\n", ($hfsr >> 1) & 1
        printf "  FORCED = %d (Forced hard fault)\n", ($hfsr >> 30) & 1
        printf "  DEBUGEVT = %d (Debug event)\n", ($hfsr >> 31) & 1
        
        # HardFault가 Forced인 경우 원인 Fault 정보도 표시
        if (($hfsr >> 30) & 1) == 1
            printf "\nCFSR (forced fault):\n"
            set $cfsr = *(uint32_t*)0xE000ED28
            printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
            
            # MemManage Fault Status (CFSR[7:0])
            if (($cfsr >> 0) & 0xFF) != 0
                printf "  MemManage Fault Status (MMFSR):\n"
                printf "    IACCVIOL = %d (Instruction access violation)\n", ($cfsr >> 0) & 1
                printf "    DACCVIOL = %d (Data access violation)\n", ($cfsr >> 1) & 1
                printf "    MUNSTKERR = %d (Unstacking error)\n", ($cfsr >> 3) & 1
                printf "    MSTKERR = %d (Stacking error)\n", ($cfsr >> 4) & 1
                printf "    MLSPERR = %d (FP lazy state error)\n", ($cfsr >> 5) & 1
                printf "    MMARVALID = %d (MMFAR valid)\n", ($cfsr >> 7) & 1
                if (($cfsr >> 7) & 1) == 1
                    printf "  MMFAR (0xE000ED34) = 0x%08x\n", *(uint32_t*)0xE000ED34
                end
            end
            
            # Bus Fault Status (CFSR[15:8])
            if (($cfsr >> 8) & 0xFF) != 0
                printf "  Bus Fault Status (BFSR):\n"
                printf "    IBUSERR = %d (Instruction bus error)\n", ($cfsr >> 8) & 1
                printf "    PRECISERR = %d (Precise data bus error)\n", ($cfsr >> 9) & 1
                printf "    IMPRECISERR = %d (Imprecise data bus error)\n", ($cfsr >> 10) & 1
                printf "    UNSTKERR = %d (Unstacking error)\n", ($cfsr >> 11) & 1
                printf "    STKERR = %d (Stacking error)\n", ($cfsr >> 12) & 1
                printf "    LSPERR = %d (FP lazy state error)\n", ($cfsr >> 13) & 1
                printf "    BFARVALID = %d (BFAR valid)\n", ($cfsr >> 15) & 1
                if (($cfsr >> 15) & 1) == 1
                    printf "  BFAR (0xE000ED38) = 0x%08x\n", *(uint32_t*)0xE000ED38
                end
            end
            
            # Usage Fault Status (CFSR[31:16])
            if (($cfsr >> 16) & 0xFFFF) != 0
                printf "  Usage Fault Status (UFSR):\n"
                printf "    UNDEFINSTR = %d (Undefined instruction)\n", ($cfsr >> 16) & 1
                printf "    INVSTATE = %d (Invalid state)\n", ($cfsr >> 17) & 1
                printf "    INVPC = %d (Invalid PC)\n", ($cfsr >> 18) & 1
                printf "    NOCP = %d (No coprocessor)\n", ($cfsr >> 19) & 1
                printf "    UNALIGNED = %d (Unaligned access)\n", ($cfsr >> 24) & 1
                printf "    DIVBYZERO = %d (Divide by zero)\n", ($cfsr >> 25) & 1
            end
        end
        
    else
        if $isr_number == 4
            # MemManage Fault
            printf "\nMemManage Fault:\n"
            set $cfsr = *(uint32_t*)0xE000ED28
            printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
            
            printf "  MemManage Fault Status (MMFSR):\n"
            printf "    IACCVIOL = %d (Instruction access violation)\n", ($cfsr >> 0) & 1
            printf "    DACCVIOL = %d (Data access violation)\n", ($cfsr >> 1) & 1
            printf "    MUNSTKERR = %d (Unstacking error)\n", ($cfsr >> 3) & 1
            printf "    MSTKERR = %d (Stacking error)\n", ($cfsr >> 4) & 1
            printf "    MLSPERR = %d (FP lazy state error)\n", ($cfsr >> 5) & 1
            printf "    MMARVALID = %d (MMFAR valid)\n", ($cfsr >> 7) & 1
            
            set $mmfar = *(uint32_t*)0xE000ED34
            printf "MMFAR (0xE000ED34) = 0x%08x\n", $mmfar
            if (($cfsr >> 7) & 1) == 1
                printf "  Valid fault address = 0x%08x\n", $mmfar
            else
                printf "  MMFARVALID is 0 - address may not be valid\n"
            end
            
            printf "\n--- System Handler Control and State ---\n"
            set $shcsr = *(uint32_t*)0xE000ED24
            printf "SHCSR (0xE000ED24) = 0x%08x\n", $shcsr
            printf "  MEMFAULTACT = %d (MemManage fault active)\n", ($shcsr >> 0) & 1
            printf "  MEMFAULTPENDED = %d (MemManage fault pending)\n", ($shcsr >> 13) & 1
            
        else
            if $isr_number == 5
                # BusFault
                printf "\n=== BusFault Detected (ISR_NUMBER = 5) ===\n"
                
                printf "\n--- Configurable Fault Status Register ---\n"
                set $cfsr = *(uint32_t*)0xE000ED28
                printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
                
                printf "  Bus Fault Status (BFSR):\n"
                printf "    IBUSERR = %d (Instruction bus error)\n", ($cfsr >> 8) & 1
                printf "    PRECISERR = %d (Precise data bus error)\n", ($cfsr >> 9) & 1
                printf "    IMPRECISERR = %d (Imprecise data bus error)\n", ($cfsr >> 10) & 1
                printf "    UNSTKERR = %d (Unstacking error)\n", ($cfsr >> 11) & 1
                printf "    STKERR = %d (Stacking error)\n", ($cfsr >> 12) & 1
                printf "    LSPERR = %d (FP lazy state error)\n", ($cfsr >> 13) & 1
                printf "    BFARVALID = %d (BFAR valid)\n", ($cfsr >> 15) & 1
                
                printf "\n--- Bus Fault Address Register ---\n"
                set $bfar = *(uint32_t*)0xE000ED38
                printf "BFAR (0xE000ED38) = 0x%08x\n", $bfar
                if (($cfsr >> 15) & 1) == 1
                    printf "  Valid fault address = 0x%08x\n", $bfar
                else
                    printf "  BFARVALID is 0 - address may not be valid (imprecise fault)\n"
                end
                
                printf "\n--- System Handler Control and State ---\n"
                set $shcsr = *(uint32_t*)0xE000ED24
                printf "SHCSR (0xE000ED24) = 0x%08x\n", $shcsr
                printf "  BUSFAULTACT = %d (BusFault active)\n", ($shcsr >> 1) & 1
                printf "  BUSFAULTPENDED = %d (BusFault pending)\n", ($shcsr >> 14) & 1
                
            else
                if $isr_number == 6
                    # UsageFault
                    printf "\n=== UsageFault Detected (ISR_NUMBER = 6) ===\n"
                    
                    printf "\n--- Configurable Fault Status Register ---\n"
                    set $cfsr = *(uint32_t*)0xE000ED28
                    printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
                    
                    printf "  Usage Fault Status (UFSR):\n"
                    printf "    UNDEFINSTR = %d (Undefined instruction)\n", ($cfsr >> 16) & 1
                    printf "    INVSTATE = %d (Invalid state)\n", ($cfsr >> 17) & 1
                    printf "    INVPC = %d (Invalid PC)\n", ($cfsr >> 18) & 1
                    printf "    NOCP = %d (No coprocessor)\n", ($cfsr >> 19) & 1
                    printf "    UNALIGNED = %d (Unaligned access)\n", ($cfsr >> 24) & 1
                    printf "    DIVBYZERO = %d (Divide by zero)\n", ($cfsr >> 25) & 1
                    
                    printf "\n--- System Handler Control and State ---\n"
                    set $shcsr = *(uint32_t*)0xE000ED24
                    printf "SHCSR (0xE000ED24) = 0x%08x\n", $shcsr
                    printf "  USGFAULTACT = %d (UsageFault active)\n", ($shcsr >> 3) & 1
                    printf "  USGFAULTPENDED = %d (UsageFault pending)\n", ($shcsr >> 12) & 1
                    
                else
                    # Fault가 아닌 경우 기본 SCB 정보 표시
                    printf "\n--- No Fault Detected (ISR_NUMBER = %d) ---\n", $isr_number
                    printf "Showing basic SCB information:\n"
                    printf "\n--- Vector Table Offset ---\n"
                    set $vtor = *(uint32_t*)0xE000ED08
                    printf "VTOR (0xE000ED08) = 0x%08x\n", $vtor
                    printf "  Vector Table Base = 0x%08x\n", $vtor & 0xFFFFFF80
                end
            end
        end
    end
    
    # Debug Fault Status는 항상 표시 (디버깅 중일 수 있음)
    printf "\n--- Debug Fault Status Register ---\n"
    set $dfsr = *(uint32_t*)0xE000ED30
    printf "DFSR (0xE000ED30) = 0x%08x\n", $dfsr
    if $dfsr != 0
        printf "  HALTED = %d\n", ($dfsr >> 0) & 1
        printf "  BKPT = %d (Breakpoint)\n", ($dfsr >> 1) & 1
        printf "  TRAP = %d (Debug trap)\n", ($dfsr >> 2) & 1
        printf "  HVC = %d (Halt instruction)\n", ($dfsr >> 3) & 1
        printf "  EXTERNAL = %d (External debug request)\n", ($dfsr >> 4) & 1
    end
end
document show_scb
Display ARM Cortex-M4 System Control Block (SCB) registers.
Check ISR_NUMBER from IPSR field of PSR register to display only relevant fault information.
ISR_NUMBER: 3=HardFault, 4=MemManage, 5=BusFault, 6=UsageFault
[Requires stopped target] - Reads SCB registers from memory-mapped addresses.
end

# SysTick 레지스터 표시
define show_systick
    printf "\n=== SysTick Registers ===\n"
    set $stcsr = *(uint32_t*)0xE000E010
    set $strvr = *(uint32_t*)0xE000E014
    set $stcvr = *(uint32_t*)0xE000E018
    set $stcr = *(uint32_t*)0xE000E01C
    
    printf "STCSR (0xE000E010) = 0x%08x\n", $stcsr
    printf "  ENABLE = %d (SysTick counter enable)\n", ($stcsr >> 0) & 1
    printf "  TICKINT = %d (SysTick exception request enable)\n", ($stcsr >> 1) & 1
    printf "  CLKSOURCE = %d (0=External, 1=Processor)\n", ($stcsr >> 2) & 1
    printf "  COUNTFLAG = %d (Count flag)\n", ($stcsr >> 16) & 1
    
    printf "STRVR (0xE000E014) = 0x%08x (Reload value)\n", $strvr
    
    printf "STCVR (0xE000E018) = 0x%08x (Current value)\n", $stcvr
    
    printf "STCR (0xE000E01C) = 0x%08x (Calibration value)\n", $stcr
    if $stcr != 0
        printf "  TENMS = %d (10ms calibration value)\n", ($stcr >> 0) & 0xFFFFFF
        printf "  SKEW = %d (Calibration skew flag)\n", ($stcr >> 30) & 1
        printf "  NOREF = %d (No reference clock flag)\n", ($stcr >> 31) & 1
    end
end
document show_systick
Display SysTick registers.
[Requires stopped target] - Reads SysTick registers from memory-mapped addresses.
end

# Fault Status 레지스터만 간단히 표시 (현재 발생한 Fault만 표시)
define show_fault_status
    # PSR 레지스터에서 IPSR 필드 추출 (비트 [8:0])
    set $ipsr = $xpsr & 0x1FF
    set $isr_number = $ipsr
    
    printf "\n=== Fault Status Registers ===\n"
    printf "Current IPSR (ISR_NUMBER) = %d\n", $isr_number
    
    if $isr_number == 3
        # HardFault
        printf "\n=== HardFault Status ===\n"
        set $hfsr = *(uint32_t*)0xE000ED2C
        printf "HFSR (0xE000ED2C) = 0x%08x\n", $hfsr
        printf "  VECTTBL = %d (Vector table hard fault)\n", ($hfsr >> 1) & 1
        printf "  FORCED = %d (Forced hard fault)\n", ($hfsr >> 30) & 1
        printf "  DEBUGEVT = %d (Debug event)\n", ($hfsr >> 31) & 1
        
        if (($hfsr >> 30) & 1) == 1
            set $cfsr = *(uint32_t*)0xE000ED28
            printf "\nForced Fault Cause:\n"
            printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
            if (($cfsr >> 0) & 0xFF) != 0
                printf "  MemManage Fault bits set\n"
                if (($cfsr >> 7) & 1) == 1
                    printf "  MMFAR = 0x%08x\n", *(uint32_t*)0xE000ED34
                end
            end
            if (($cfsr >> 8) & 0xFF) != 0
                printf "  Bus Fault bits set\n"
                if (($cfsr >> 15) & 1) == 1
                    printf "  BFAR = 0x%08x\n", *(uint32_t*)0xE000ED38
                end
            end
            if (($cfsr >> 16) & 0xFFFF) != 0
                printf "  Usage Fault bits set\n"
            end
        end
        
    else
        if $isr_number == 4
            # MemManage Fault
            printf "\n=== MemManage Fault Status ===\n"
            set $cfsr = *(uint32_t*)0xE000ED28
            printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
            printf "  MMFSR bits: IACCVIOL=%d DACCVIOL=%d\n", ($cfsr >> 0) & 1, ($cfsr >> 1) & 1
            printf "  MMARVALID = %d\n", ($cfsr >> 7) & 1
            if (($cfsr >> 7) & 1) == 1
                printf "  MMFAR = 0x%08x\n", *(uint32_t*)0xE000ED34
            end
            
        else
            if $isr_number == 5
                # BusFault
                printf "\n=== BusFault Status ===\n"
                set $cfsr = *(uint32_t*)0xE000ED28
                printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
                printf "  BFSR bits: IBUSERR=%d PRECISERR=%d IMPRECISERR=%d\n", \
                    ($cfsr >> 8) & 1, ($cfsr >> 9) & 1, ($cfsr >> 10) & 1
                printf "  BFARVALID = %d\n", ($cfsr >> 15) & 1
                if (($cfsr >> 15) & 1) == 1
                    printf "  BFAR = 0x%08x\n", *(uint32_t*)0xE000ED38
                else
                    printf "  Imprecise fault - BFAR not valid\n"
                end
                
            else
                if $isr_number == 6
                    # UsageFault
                    printf "\n=== UsageFault Status ===\n"
                    set $cfsr = *(uint32_t*)0xE000ED28
                    printf "CFSR (0xE000ED28) = 0x%08x\n", $cfsr
                    printf "  UFSR bits: UNDEFINSTR=%d INVSTATE=%d INVPC=%d\n", \
                        ($cfsr >> 16) & 1, ($cfsr >> 17) & 1, ($cfsr >> 18) & 1
                    printf "  UNALIGNED=%d DIVBYZERO=%d\n", \
                        ($cfsr >> 24) & 1, ($cfsr >> 25) & 1
                    
                else
                    printf "\nNo Fault detected (ISR_NUMBER = %d)\n", $isr_number
                end
            end
        end
    end
end
document show_fault_status
Display fault status registers briefly.
Check ISR_NUMBER from IPSR field of PSR register to display only relevant fault information.
ISR_NUMBER: 3=HardFault, 4=MemManage, 5=BusFault, 6=UsageFault
[Requires stopped target] - Reads fault status registers from memory-mapped addresses.
end

# ============================================================================
# 5. Memory Protection Unit (MPU) Analysis
# ============================================================================

# MPU 설정 확인 및 분석
define analyze_mpu_config
    printf "\n=== MPU Configuration Analysis ===\n"
    
    # MPU Type Register 확인 (0xE000ED90)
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
    
    # Region 개수 계산 (DREGION 값이 실제 개수)
    set $mpu_region_count = $mpu_dregion
    set $mpu_iregion_count = $mpu_iregion
    
    if $mpu_present == 1
        printf "MPU: Present\n"
        printf "  MPU Type: "
        if $mpu_separate == 1
            printf "Separate instruction/data MPU\n"
            printf "  Instruction regions: %d\n", $mpu_iregion_count
        else
            printf "Unified MPU\n"
        end
        printf "  Data regions: %d\n", $mpu_region_count
        printf "\n"
        
        # MPU Control Register (0xE000ED94)
        set $mpu_ctrl = *(uint32_t*)0xE000ED94
        set $mpu_enable = ($mpu_ctrl >> 0) & 1
        set $hfnmiena = ($mpu_ctrl >> 1) & 1
        set $privdefena = ($mpu_ctrl >> 2) & 1
        
        printf "MPU_CTRL (0xE000ED94) = 0x%08x\n", $mpu_ctrl
        printf "  ENABLE = %d", $mpu_enable
        if $mpu_enable == 1
            printf " (MPU is enabled)\n"
        else
            printf " (MPU is disabled)\n"
        end
        printf "  HFNMIENA = %d (HardFault/NMI enable)\n", $hfnmiena
        printf "  PRIVDEFENA = %d (Privileged default memory map enable)\n", $privdefena
        
        if $mpu_enable == 1
            printf "\nActive MPU Regions:\n"
            set $region_idx = 0
            set $active_regions = 0
            
            while $region_idx < $mpu_region_count
                # MPU Region Number Register (0xE000ED98)
                set $mpu_rnr = 0xE000ED98
                set $mpu_rbar = 0xE000ED9C
                set $mpu_rasr = 0xE000EDA0
                
                # Region 선택
                set *(uint32_t*)$mpu_rnr = $region_idx
                
                # Region Base Address Register 읽기
                set $rbar = *(uint32_t*)$mpu_rbar
                set $region_base = $rbar & 0xFFFFFFE0
                set $valid = ($rbar >> 4) & 1
                
                # Region Attribute and Size Register 읽기
                set $rasr = *(uint32_t*)$mpu_rasr
                set $region_enable = ($rasr >> 0) & 1
                set $region_size = (($rasr >> 1) & 0x1F)
                set $region_size_bytes = 1 << ($region_size + 1)
                set $srd = (($rasr >> 8) & 0xFF)
                set $b = (($rasr >> 16) & 1)
                set $c = (($rasr >> 17) & 1)
                set $s = (($rasr >> 18) & 1)
                set $tex = (($rasr >> 19) & 0x7)
                set $ap = (($rasr >> 24) & 0x7)
                set $xn = (($rasr >> 28) & 1)
                
                if $region_enable == 1
                    set $active_regions = $active_regions + 1
                    printf "\n  Region %d: Base=0x%08x Size=%d bytes\n", \
                        $region_idx, $region_base, $region_size_bytes
                    printf "    Enable=1 Valid=%d\n", $valid
                    
                    # Access Permission
                    printf "    AP (Access Permission): "
                    if $ap == 0
                        printf "No access (Privileged/User)\n"
                    else
                        if $ap == 1
                            printf "Privileged R/W, User No access\n"
                        else
                            if $ap == 2
                                printf "Privileged R/W, User Read-only\n"
                            else
                                if $ap == 3
                                    printf "Full access (Privileged/User)\n"
                                else
                                    if $ap == 5
                                        printf "Privileged R/W, User Read-only\n"
                                    else
                                        if $ap == 6
                                            printf "Privileged R/W, User No access\n"
                                        else
                                            printf "Reserved (0x%x)\n", $ap
                                        end
                                    end
                                end
                            end
                        end
                    end
                    
                    # Execute Never
                    if $xn == 1
                        printf "    XN (Execute Never): Enabled\n"
                    else
                        printf "    XN (Execute Never): Disabled (executable)\n"
                    end
                    
                    # Cache attributes
                    printf "    Cache: TEX=%d C=%d B=%d S=%d\n", $tex, $c, $b, $s
                end
                
                set $region_idx = $region_idx + 1
            end
            
            if $active_regions == 0
                printf "\nNo active MPU regions configured\n"
            else
                printf "\nTotal active regions: %d\n", $active_regions
            end
            
            # MPU 설정과 MemManage Fault의 관계
            printf "\nMPU and MemManage Fault:\n"
            printf "  - If MemManage Fault occurred, check if fault address\n"
            printf "    is within any MPU region and has proper permissions\n"
            printf "  - Use 'analyze_fault_address <address>' to check\n"
        else
            printf "\nMPU is not enabled\n"
            printf "  [NOTE] MPU exists but is currently disabled\n"
            printf "  [NOTE] Memory accesses are not protected by MPU\n"
        end
    else
        printf "MPU: Not present in this MCU\n"
        printf "  [NOTE] DREGION = 0 indicates MPU is not implemented\n"
    end
end
document analyze_mpu_config
Analyze MPU (Memory Protection Unit) configuration.
[Requires stopped target] - Reads MPU registers from memory-mapped addresses.
Useful for debugging MemManage Faults by checking MPU region settings and permissions.
end

# ============================================================================
# 6. 인터럽트 및 예외 처리 디버깅
# ============================================================================

# 예외 상태 확인
define show_exception
    printf "\n=== Exception Status ===\n"
    printf "XPSR = 0x%08x\n", $xpsr
    
    # IPSR 필드 추출 (비트 [8:0])
    set $ipsr = $xpsr & 0x1FF
    printf "  IPSR (ISR_NUMBER): %d\n", $ipsr
    if $ipsr != 0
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
    else
        printf "  No active exception (Thread mode)\n"
    end
    
    # APSR 필드 (비트 [31:27])
    printf "  APSR: N=%d Z=%d C=%d V=%d Q=%d\n", \
        ($xpsr >> 31) & 1, \
        ($xpsr >> 30) & 1, \
        ($xpsr >> 29) & 1, \
        ($xpsr >> 28) & 1, \
        ($xpsr >> 27) & 1
    
    printf "\n=== Exception Priority Masks ===\n"
    printf "PRIMASK = 0x%08x (IRQ disabled: %d)\n", $primask, $primask
    printf "BASEPRI = 0x%08x\n", $basepri
    printf "FAULTMASK = 0x%08x\n", $faultmask
    printf "\n=== Exception Context ===\n"
    printf "SP = 0x%08x\n", $sp
    printf "LR = 0x%08x (EXC_RETURN: 0x%08x)\n", $lr, $lr
    printf "PC = 0x%08x\n", $pc
end
document show_exception
Display current exception status and context.
[Requires stopped target] - Reads PSR and other registers from the target.
end

# 예외 벡터 테이블 확인
define show_vector_table
    # VTOR 레지스터에서 실제 벡터 테이블 주소 확인
    set $vtor = *(uint32_t*)0xE000ED08
    set $vt_base = $vtor & 0xFFFFFF80
    
    printf "\n=== Exception Vector Table ===\n"
    printf "VTOR (0xE000ED08) = 0x%08x\n", $vtor
    printf "Vector Table Base = 0x%08x\n", $vt_base
    printf "\n=== First 16 Vectors ===\n"
    
    set $i = 0
    set $max_vectors = 16
    while $i < $max_vectors
        set $vt_addr = (char *)$vt_base + ($i * 4)
        # 메모리 접근 시도 (실패해도 계속 진행)
        printf "Vector[%2d] (0x%08x): 0x%08x\n", $i, $vt_addr, *(uint32_t*)$vt_addr
        set $i = $i + 1
    end
end
document show_vector_table
Display first 16 entries of exception vector table.
Reads VTOR register to get actual vector table base address.
[Requires stopped target] - Reads vector table from memory.
end

# 인터럽트 핸들러에 breakpoint 설정
define break_handler
    if $argc == 1
        hbreak $arg0
        commands
            silent
            printf "\n=== Interrupt Handler Hit: %s ===\n", $arg0
            show_exception
            continue
        end
    else
        printf "Usage: break_handler <handler_name>\n"
        printf "Example: break_handler SysTick_Handler\n"
    end
end
document break_handler
Set breakpoint on interrupt handler and automatically display exception status when handler is called.
[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the handler is called (target must stop at that point).
end

# ============================================================================
# 5. 실행 제어 유틸리티
# ============================================================================

# 단계별 실행 시 레지스터 자동 표시
define step_trace
    define hook-step
        printf "\n--- Step: PC=0x%08x, LR=0x%08x ---\n", $pc, $lr
        x/1i $pc
    end
    printf "Step tracing enabled. Use 'step' or 'next' to trace.\n"
end
document step_trace
Automatically display PC and LR during step execution.
[Can be used while running] - Only sets up a hook, does not immediately access target.
Note: The hook will execute when you use 'step' or 'next' commands (target must stop at that point).
end

# step_trace 비활성화
define step_trace_off
    define hook-step
    end
    printf "Step tracing disabled.\n"
end
document step_trace_off
Disable step tracing.
[Can be used while running] - Only modifies hook configuration, does not access target.
end

# 특정 함수 호출 시 자동 breakpoint
define trace_function
    if $argc == 1
        printf "[INFO]  trace_function is a wrapper for trace_enter.\n"
        printf "[INFO]  For detailed tracing with registers and arguments, use 'trace_enter' directly.\n"
        printf "[INFO]  Calling trace_enter...\n"
        printf "\n"
        trace_enter $arg0
    else
        printf "Usage: trace_function <function_name>\n"
        printf "Example: trace_function my_function\n"
        printf "\n"
        printf "Note: This function is a wrapper for 'trace_enter'.\n"
        printf "      For detailed tracing, use 'trace_enter' directly.\n"
    end
end
document trace_function
Wrapper function for trace_enter (deprecated - use trace_enter for detailed tracing).
This function calls trace_enter which provides:
  - Function entry point (PC, SP, LR)
  - Function arguments (R0-R3, ARM calling convention)
  - Preserved registers (R4-R11)
  - Call stack (backtrace)

[Can be used while running] - Breakpoints can be set while target is running.
Note: The breakpoint will trigger when the function is called (target must stop at that point).
WARNING: This is a wrapper function. Consider using 'trace_enter' directly for better functionality.
end

# ============================================================================
# 6. 시스템 상태 확인
# ============================================================================

# 전체 시스템 상태 요약
define status
    printf "\n========================================\n"
    printf "  Cortex-M4 System Status\n"
    printf "========================================\n"
    show_regs_hex
    printf "\n"
    show_stack
    printf "\n"
    show_bp
    printf "\n"
    info program
end
document status
Display summary of complete system status.
[Requires stopped target] - Reads registers and memory from the target.
end

# 리셋 후 초기화 상태 확인
define check_init
    # monitor reset halt는 OpenOCD/J-Link 명령어
    # 참고: OpenOCD에서는 'monitor reset halt' 또는 'monitor reset halt'를 사용
    # 일부 환경에서는 'monitor halt' 또는 'monitor reset'만 지원할 수 있음
    printf "Resetting target...\n"
    # OpenOCD/J-Link monitor 명령어 시도
    # 실패 시에도 계속 진행 (일부 환경에서는 지원되지 않을 수 있음)
    monitor reset halt
    printf "\n=== After Reset ===\n"
    show_regs
    printf "\n=== Vector Table ===\n"
    # VTOR 레지스터에서 실제 벡터 테이블 주소 확인
    # VTOR 읽기 시도 (실패해도 계속 진행)
    set $vtor = *(uint32_t*)0xE000ED08
    set $vt_base = $vtor & 0xFFFFFF80
    printf "VTOR Base: 0x%08x\n", $vt_base
    # 벡터 테이블 접근 시도 (실패해도 계속 진행)
    printf "Reset Handler: 0x%08x\n", *(uint32_t*)((char *)$vt_base + 4)
    printf "Initial SP: 0x%08x\n", *(uint32_t*)((char *)$vt_base + 0)
end
document check_init
Check initial state after reset.
[Requires stopped target] - Uses 'monitor reset halt' to reset target, then reads registers and memory.
Note: The target will be reset and halted when this command is executed.
end

# ============================================================================
# 7. 메모리 검색 유틸리티
# ============================================================================

# 메모리에서 패턴 검색
define find_pattern
    if $argc == 3
        # 입력 검증
        if $arg1 > $arg0
            set $size = $arg1 - $arg0
            if $size <= 1048576
                set $start = $arg0
                set $end = $arg1
                set $pattern = $arg2
                set $found = 0
                set $addr = $start
                
                # 무한 루프 방지: 최대 반복 횟수 계산
                set $max_iterations = ($size + 3) / 4
                set $iteration = 0
                
                printf "Searching for pattern 0x%08x in range 0x%08x - 0x%08x (%d bytes)\n", \
                    $pattern, $start, $end, $size
                
                set $find_pattern_loop_exit = 0
                while $addr < $end && $iteration < $max_iterations && $find_pattern_loop_exit == 0
                    set $iteration = $iteration + 1
                    # 메모리 접근 시도 (접근 불가능한 영역이면 오류 발생 가능)
                    set $value = *(uint32_t*)$addr
                    if $value == $pattern
                        printf "Found at 0x%08x: 0x%08x\n", $addr, $pattern
                        set $found = $found + 1
                        # 너무 많은 결과는 출력하지 않음 (100개 제한)
                        if $found >= 100
                            printf "... (stopping after 100 matches)\n"
                            set $find_pattern_loop_exit = 1
                        end
                    end
                    if $find_pattern_loop_exit == 0
                        set $addr = (char *)$addr + 4
                    end
                end
                
                # 루프 종료 확인
                if $iteration >= $max_iterations && $addr < $end
                    printf "Warning: Maximum iterations reached, search may be incomplete\n"
                end
                
                printf "Total found: %d\n", $found
            else
                printf "Error: Search range too large (max 1MB, got %d bytes)\n", $size
            end
        else
            printf "Error: End address (0x%08x) must be greater than start address (0x%08x)\n", \
                $arg1, $arg0
        end
    else
        printf "Usage: find_pattern <start_addr> <end_addr> <pattern>\n"
        printf "Example: find_pattern 0x20000000 0x20001000 0x12345678\n"
        printf "Note: Search range must be between 1 byte and 1MB\n"
    end
end
document find_pattern
Search for 32-bit pattern in memory range.
[Requires stopped target] - Reads memory from the target to search for patterns.
Note: Uses internal variables for loop iteration (required for address increment).
Note: Input values ($arg0, $arg1, $arg2) are numeric, so parsing issues are minimal.
end

# ============================================================================
# 8. GDB 서버 연결 관리
# ============================================================================

# GDB 서버 연결 상태 확인
define check_connection
    printf "\n=== GDB Server Connection Status ===\n"
    # info target으로 연결 상태 확인
    info target
    printf "\n=== Connection Test ===\n"
    # 간단한 레지스터 읽기로 연결 테스트
    # 실패하면 연결이 끊어진 것으로 판단
    printf "Testing connection by reading PC register...\n"
    printf "PC = 0x%08x\n", $pc
    printf "\nConnection appears to be active.\n"
    printf "If connection fails, use 'reconnect_target' to reconnect.\n"
end
document check_connection
Check GDB server connection status.
[Requires stopped target] - Tests connection by reading registers.
end

# 타겟 재연결 시도
define reconnect_target
    printf "\n=== Reconnecting to GDB Server ===\n"
    printf "Step 1: Detaching from current target...\n"
    detach
    printf "Step 2: Reconnecting to localhost:3333...\n"
    printf "Note: If server is not running, start OpenOCD/J-Link server first.\n"
    target remote localhost:3333
    printf "\n=== Connection Status ===\n"
    info target
    printf "\nIf connection failed, check:\n"
    printf "  1. OpenOCD/J-Link server is running\n"
    printf "  2. Server is listening on port 3333\n"
    printf "  3. Firewall is not blocking the connection\n"
end
document reconnect_target
Reconnect to GDB server (detach and reconnect).
[Can be used while running] - Only modifies GDB connection, does not access target memory.
Note: Requires GDB server to be running on localhost:3333.
end

# GDB 서버 종료 안내 및 연결 해제
define restart_server
    printf "\n=== GDB Server Restart Guide ===\n"
    printf "\nGDB scripts cannot directly kill and restart the server.\n"
    printf "Please follow these steps:\n"
    printf "\n1. Detach from current target:\n"
    printf "   (gdb) detach\n"
    printf "\n2. Shutdown OpenOCD server (if using OpenOCD):\n"
    printf "   In OpenOCD terminal: Ctrl+C\n"
    printf "   Or use: monitor shutdown\n"
    printf "\n3. Restart OpenOCD/J-Link server:\n"
    printf "   Linux: openocd -f interface/jlink.cfg -f target/stm32f4x.cfg\n"
    printf "   Windows: openocd.exe -f interface/jlink.cfg -f target/stm32f4x.cfg\n"
    printf "   Or start J-Link GDB Server manually\n"
    printf "\n4. Reconnect in GDB:\n"
    printf "   (gdb) target remote localhost:3333\n"
    printf "   (gdb) load\n"
    printf "\nAlternatively, use 'reconnect_target' after restarting the server.\n"
    printf "\nDo you want to detach now? (This will disconnect from the target)\n"
    printf "Use 'detach' command to disconnect.\n"
end
document restart_server
Display guide for restarting GDB server.
[Can be used while running] - Only displays information, does not modify connection.
Note: GDB scripts cannot directly kill/restart the server process.
end

# GDB 서버 종료 (OpenOCD의 경우)
define shutdown_server
    printf "\n=== Shutting Down GDB Server ===\n"
    printf "Attempting to shutdown OpenOCD/J-Link server...\n"
    printf "Note: This only works if using OpenOCD with 'monitor shutdown' support.\n"
    printf "For J-Link, you may need to manually stop the server.\n"
    # monitor shutdown 시도 (OpenOCD에서 지원)
    # 실패해도 계속 진행
    monitor shutdown
    printf "\nServer shutdown command sent.\n"
    printf "If server is still running, stop it manually:\n"
    printf "  - OpenOCD: Press Ctrl+C in the OpenOCD terminal\n"
    printf "  - J-Link: Close the J-Link GDB Server window or use Task Manager\n"
    printf "\nAfter server stops, use 'reconnect_target' to reconnect.\n"
end
document shutdown_server
Shutdown GDB server (OpenOCD/J-Link).
[Can be used while running] - Sends shutdown command to server.
Note: May not work with all server types. Manual shutdown may be required.
end

# ============================================================================
# 초기화 메시지
# ============================================================================

printf "\n"
printf "========================================\n"
printf "  Cortex-M4 GDB Utilities Loaded\n"
printf "========================================\n"
printf "\nAvailable commands:\n"
printf "\n[Requires stopped target] - Commands that read registers/memory:\n"
printf "  show_regs         - Show all registers\n"
printf "  show_regs_hex     - Show registers in hex format\n"
printf "  show_stack        - Show stack contents\n"
printf "  dump_mem          - Dump memory in multiple formats\n"
printf "  show_exception    - Show exception status\n"
printf "  show_vector_table - Show exception vector table\n"
printf "  show_scb          - Show System Control Block registers\n"
printf "  show_systick      - Show SysTick registers\n"
printf "  show_fault_status - Show fault status registers\n"
printf "  status            - Show complete system status\n"
printf "  check_init        - Check initialization after reset\n"
printf "  find_pattern      - Search for pattern in memory\n"
printf "  check_connection  - Check GDB server connection status\n"
printf "\n[Can be used while running] - Commands that configure debugger:\n"
printf "  hb                - Set hardware breakpoint\n"
printf "  chb               - Set conditional hardware breakpoint\n"
printf "  show_bp           - Show all breakpoints/watchpoints\n"
printf "  enable_all_bp     - Enable all breakpoints\n"
printf "  disable_all_bp    - Disable all breakpoints\n"
printf "  break_handler     - Set breakpoint on interrupt handler\n"
printf "  step_trace        - Enable step tracing\n"
printf "  step_trace_off    - Disable step tracing\n"
printf "  trace_function    - Trace function calls\n"
printf "  reconnect_target  - Reconnect to GDB server\n"
printf "  restart_server    - Show server restart guide\n"
printf "  shutdown_server   - Shutdown GDB server\n"
printf "\nUse 'help <command>' for detailed information.\n"
printf "========================================\n"
printf "\n"

