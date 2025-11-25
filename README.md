# Cortex-M4 Processor Based MCU GDB Script Suites

ARM Cortex-M4 프로세서 기반 MCU를 위한 GDB 스크립트 모음입니다.  
OpenOCD GDB Server(openocd-mcu.exe) + GDB Client(arm-none-eabi-gdb.exe) + J-Link + VS Code + Cortex-Debug Extension 환경에서 검증하였습니다.

## 📖 목차

- [빠른 시작](#빠른-시작-가이드-초보자용) - Beginner를 위한 5분 가이드
- [설치 및 설정](#개발-환경-설정) - 개발 환경 구축
- [스크립트 파일 개요](#파일-목록) - 각 스크립트 파일의 기능
- [기본 사용법](#주요-사용-예제) - Beginner/Intermediate를 위한 실전 예제
- [고급 기능](#고급-fault-디버깅-기능-cm4_smartgs) - Intermediate/Expert를 위한 고급 기능
- [Tailoring 가이드](#5-tailoring-가이드) - 타겟별 설정 가이드
- [참고 자료](#추가-리소스) - 추가 학습 자료

## 🎯 이 도구가 제공하는 것

이 GDB 스크립트 모음은 Cortex-M4 기반 임베디드 시스템 디버깅을 위한 전문적인 도구입니다:

- ✅ **자동 환경 감지**: FreeRTOS Pre-RTOS/Post-RTOS 단계 자동 감지
- ✅ **스마트 Fault 분석**: HardFault, MemManage, BusFault, UsageFault 전문 분석
- ✅ **고급 디버깅 기능**: MPU 분석, DWT 활용, 자동 Breakpoint 설정
- ✅ **FreeRTOS 통합**: 태스크 분석, 스택 오버플로우 감지, 동기화 객체 분석
- ✅ **타겟별 Tailoring**: 중앙 집중식 설정 관리 (`cm4_config.gs`)

## 👥 대상 독자

- **Beginner**: 기본 디버깅 명령어와 빠른 시작 가이드
- **Intermediate**: FreeRTOS 환경 분석 및 고급 디버깅 기법
- **Expert**: Fault 원인 분석, 성능 최적화, 실시간 모니터링

## ⚡ 빠른 링크

- [빠른 시작 가이드](#빠른-시작-가이드-초보자용) - 5분 안에 시작하기
- [Tailoring 가이드](#5-tailoring-가이드) - 타겟별 설정
- [Fault 디버깅](#고급-fault-디버깅-기능-cm4_smartgs) - Exception Fault 분석
- [TO-DO.md](TO-DO.md) - 미구현 기능 및 개선 사항

## 파일 목록

### 1. `gdb_commands.csv`
GDB 명령어 리스트와 설명이 포함된 CSV 파일입니다. 엑셀 또는 LibreOffice Calc에서 열어서 필터링 및 검색이 가능합니다.

**주요 카테고리:**
- Breakpoint: breakpoint 설정 및 관리
- Watchpoint: watchpoint 설정 및 관리
- Execution Control: 프로그램 실행 제어
- Stack: 스택 프레임 조작
- Variables: 변수 확인 및 수정
- Registers: 레지스터 확인 및 수정
- Memory: 메모리 읽기/쓰기
- Monitor Commands: OpenOCD/J-Link monitor 명령어
- ARM Cortex-M Specific: Cortex-M 특화 명령어
- Scripts: GDB 스크립트 관련 명령어

### 2. `cm4_config.gs`
타겟별 설정을 중앙 관리하는 설정 파일입니다. **가장 먼저 로드해야 합니다.**

**주요 기능:**
- FreeRTOS 심볼 설정 (`pxCurrentTCB`, `_estack` 등)
- TCB 구조체 오프셋 설정
- 메모리 레이아웃 설정 (Flash, SRAM, Peripheral 범위)
- 설정 확인 및 검증 함수 제공 (`show_config`, `verify_config`)

**로드 순서:** 다른 모든 스크립트보다 먼저 로드해야 합니다.

**자세한 내용:** [Tailoring 가이드 - 설정 파일](#56-설정-파일-cm4_configgs) 섹션 참조

### 3. `cm4_utils.gs`
기본 유틸리티 스크립트 모음입니다.

**주요 기능:**
- 레지스터 모니터링 (`show_regs`, `show_regs_hex`, `show_stack`)
- Breakpoint 관리 (`hb`, `chb`, `show_bp`)
- 메모리 덤프 (`dump_mem`)
  - 크기 기반 자동 형식 선택 (1-3바이트: Byte, 4-15바이트: Halfword, 16+바이트: Word)
  - 홀수 바이트 및 나머지 바이트 자동 처리
  - 모든 바이트 정확히 읽기 (누락 없음)
  - **참고**: `eval` 명령어 사용으로 GDB 변수 할당 문제 해결
- System Control Block (SCB) 레지스터 표시 (`show_scb`, `show_systick`, `show_fault_status`)
  - PSR 레지스터의 IPSR 필드에서 ISR_NUMBER를 확인하여 현재 발생한 Fault에 해당하는 정보만 표시
  - ISR_NUMBER: 3=HardFault, 4=MemManage, 5=BusFault, 6=UsageFault
- Memory Protection Unit (MPU) 분석 (`analyze_mpu_config`)
  - MPU 설정 확인 및 활성화된 영역 분석
  - MemManage Fault 디버깅에 유용
- 예외 처리 디버깅 (`show_exception`, `show_vector_table`, `break_handler`)
- 실행 제어 (`step_trace`, `trace_function`)
- 시스템 상태 확인 (`status`, `check_init`)

**명령어 사용 조건:**

**타겟이 멈춰 있어야 하는 명령어들** (레지스터/메모리 읽기):
- `show_regs`, `show_regs_hex` - 레지스터 값 읽기
- `show_stack` - 스택 메모리 읽기
- `dump_mem` - 메모리 읽기
- `show_exception` - 레지스터 읽기
- `show_vector_table` - 메모리 읽기
- `show_scb`, `show_systick`, `show_fault_status` - 메모리 매핑 레지스터 읽기
- `status` - 레지스터 및 메모리 읽기
- `check_init` - 타겟 리셋 후 레지스터/메모리 읽기
- `find_pattern` - 메모리 검색
- `check_connection` - GDB 서버 연결 상태 확인

**실행 중에도 사용 가능한 명령어들** (디버거 설정):
- `hb`, `chb` - Breakpoint 설정
- `show_bp` - Breakpoint 목록 조회 (타겟 메모리 접근 없음)
- `enable_all_bp`, `disable_all_bp` - Breakpoint 활성화/비활성화
- `break_handler` - 인터럽트 핸들러에 Breakpoint 설정
- `step_trace`, `step_trace_off` - Step tracing hook 설정
- `trace_function` - 함수 호출 추적을 위한 Breakpoint 설정
- `reconnect_target` - GDB 서버 재연결
- `restart_server` - 서버 재시작 가이드 표시
- `shutdown_server` - GDB 서버 종료 (OpenOCD 지원)

**참고:** 각 명령어의 `help <command>`를 실행하면 상세한 사용 조건을 확인할 수 있습니다.

### 4. `cm4_watchpoints.gs`
Watchpoint 관리 전용 스크립트입니다.

**주요 기능:**
- Watchpoint 설정 (`watch_var`, `watch_ptr`, `watch_array`, `watch_addr`)
  - 하드웨어 watchpoint 제한(4개) 안내 포함
  - 주소 검증 및 입력 검증 포함
- Read/Access watchpoint (`rwatch_var`, `awatch_var`)
- 조건부 watchpoint (`watch_if`, `watch_range`)
- 특수 시나리오 (`watch_stack_overflow`, `watch_buffer_overflow`, `trace_global`, `watch_value`)
  - 스택 오버플로우 감지: `show_stack`, `show_regs` 함수 의존성 (cm4_utils.gs 필요)
  - 버퍼 오버플로우 감지: `dump_mem` 함수 의존성 (cm4_utils.gs 필요), 입력 검증 포함
- Watchpoint 모니터링 (`watch_info_hook`, `watch_stats`)
  - GDB 7.0+ 요구사항 명시 (내부 변수 사용)
- Watchpoint 관리 (`clear_watchpoints`, `enable_watchpoints`, `disable_watchpoints`)
  - 무한 루프 방지 로직 포함
  - 안전한 일괄 처리

### 5. `cm4_debug.gs`
고급 디버깅 기능 스크립트입니다.

**주요 기능:**
- 디버깅 세션 초기화 (`init_debug`)
- 함수 호출 추적 (`trace_enter`, `trace_return`)
- 메모리 보호 (`protect_memory`)
- 루프 감지 (`detect_loop`)
- 변수 변경 히스토리 (`watch_history`)
- 인터럽트 분석 (`measure_handler`)
- 메모리 패턴 검증 (`verify_pattern`)

### 6. `cm4_freertos.gs`
FreeRTOS 환경 감지 및 컨텍스트 분석 스크립트입니다.

**Phase 1: Smart Analysis Foundation**
- FreeRTOS 환경 감지 (`detect_rtos_phase`, `check_rtos_symbols`)
  - Pre-RTOS vs Post-RTOS 자동 감지
  - FreeRTOS 심볼 존재 여부 확인
- 컨텍스트 감지 (`detect_context`, `get_current_task`)
  - Thread mode vs Handler mode 구분
  - MSP vs PSP 스택 포인터 구분
  - 현재 태스크 정보 확인
- 스택 포인터 분석 (`get_active_stack`)
  - 활성 스택 포인터 확인
  - 스택 정렬 검사
  - 스택 경계 정보

**Phase 2: Pre-RTOS Analysis Tools**
- Pre-RTOS Fault 분석 (`analyze_fault_pre_rtos`)
  - Pre-RTOS 환경 확인
  - 기본 Fault 정보 (Fault status registers)
  - MSP 스택 분석 (스택 내용, 경계)
  - 초기화 함수 컨텍스트 (backtrace)
  - 하드웨어 설정 상태 (CONTROL, PRIMASK, VTOR 등)
  - 메모리 맵 검증 (주소 범위 검증)
- 초기화 순서 검증 (`verify_init_sequence`)
  - 클럭 설정 확인 (SysTick clock source)
  - 메모리 맵 설정 확인 (VTOR, address ranges)
  - 인터럽트 벡터 테이블 확인 (Reset handler, HardFault handler)
  - 하드웨어 초기화 상태 확인 (CONTROL, PRIMASK, BASEPRI, FAULTMASK, SysTick)
- 하드웨어 설정 확인 (`check_hardware_config`)
  - 클럭 설정 레지스터 (SysTick clock source, calibration)
  - 메모리 보호 설정 (MPU enable status, regions)
  - 인터럽트 우선순위 설정 (System handler priorities, mask registers)
- Pre-RTOS 스택 분석 (`analyze_stack_pre_rtos`)
  - MSP 사용 확인 (Pre-RTOS는 MSP만 사용)
  - 스택 경계 확인 (`_estack` 심볼)
  - 스택 오버플로우 감지 (의심스러운 값 패턴 검사)
  - 초기화 함수 호출 스택 (backtrace)

**Phase 3: Post-RTOS Analysis Tools**
- 태스크 분석 도구
  - `show_tasks [simple|rich]` - 모든 태스크를 테이블 형식으로 표시 (FreeRTOS 리스트 직접 순회)
    - 출력 모드:
      - `simple` (기본값): 기본 정보 (TID, NAME, STATE, PRI)
      - `rich`: 상세 정보 (TID, NAME, STATE, PRI, STACK(USED/SIZE), PC, SP, RUNTIME)
    - 최대 태스크 수 제한:
      - `$CONFIG_SHOW_TASKS_MAX_TASKS` 변수로 설정 (기본값: 200, cm4_config.gs에서 설정)
    - 실행 중/중단 상태 모두에서 동작 가능
    - 성능 최적화: strcmp 호출 완전 제거, 실제 타겟에서 약 2.5초 이내 실행 (30개 태스크 기준, 약 20배 성능 향상)
    - 예제:
      - `show_tasks` - Simple 모드 (기본값)
      - `show_tasks simple` - Simple 모드: TID, Name, State, Priority
      - `show_tasks rich` - Rich 모드: STACK(USED/SIZE), PC, SP, runtime 포함
  - `analyze_tasks` - 모든 태스크 상태 분석 (현재 태스크 정보, 태스크 리스트 가이드)
  - `show_task_info <TCB_address>` - 특정 태스크 상세 정보 (TCB 구조체, 스택 정보, 우선순위, 태스크 이름)
  - `check_task_stacks` - 모든 태스크 스택 오버플로우 검사 (스택 마커 검증, 스택 사용률, 의심스러운 값 패턴)
- Post-RTOS Fault 분석 (`analyze_fault_post_rtos`)
  - 현재 컨텍스트 확인 (Task vs Interrupt)
  - 현재 태스크 식별 (TCB 정보, 우선순위, 태스크 이름)
  - 스택 분석 (Task stack vs Interrupt stack)
  - 기본 Fault 정보 (CFSR, HFSR, MMFAR, BFAR)
  - 다른 태스크 상태 확인 가이드
  - 스케줄러 상태 확인 가이드
  - 동기화 객체 상태 확인 가이드
- 동기화 객체 분석
  - `analyze_sync_objects` - 동기화 객체 상태 분석 (Queue, Semaphore, Event Group, Mutex 가이드, 현재 태스크 대기 상태)
  - `check_queue_integrity <queue_handle>` - 큐 무결성 검사 (큐 구조체 손상 여부, 대기 리스트 무결성)
- 스케줄러 분석 (`analyze_scheduler`)
  - 스케줄러 실행 상태 (xTaskGetSchedulerState 가이드)
  - 태스크 전환 가능 여부 (인터럽트 상태 확인)
  - 우선순위 역전 발생 여부 확인 가이드
  - 스케줄러 중지 원인 확인 가이드
  - 현재 실행 중인 태스크 정보
  - Ready tasks 확인 가이드
  - Tick count 확인 가이드

**명령어 사용 조건:**

**타겟이 멈춰 있어야 하는 명령어들** (레지스터/메모리 읽기):
- `detect_rtos_phase` - FreeRTOS 단계 감지 (pxCurrentTCB 읽기)
- `detect_context` - 컨텍스트 감지 (레지스터 읽기)
- `get_current_task` - 현재 태스크 정보 (TCB 구조체 읽기)
- `get_active_stack` - 활성 스택 포인터 분석 (레지스터 읽기)
- `analyze_fault_pre_rtos` - Pre-RTOS Fault 분석 (레지스터/메모리 읽기)
- `verify_init_sequence` - 초기화 순서 검증 (레지스터/메모리 읽기)
- `check_hardware_config` - 하드웨어 설정 확인 (레지스터 읽기)
- `analyze_stack_pre_rtos` - Pre-RTOS 스택 분석 (레지스터/메모리 읽기)
- `show_tasks` - 모든 태스크 테이블 표시 (FreeRTOS 리스트 순회, 메모리 직접 읽기)
- `analyze_tasks` - 태스크 분석 (TCB 구조체 읽기)
- `show_task_info` - 특정 태스크 상세 정보 (TCB 구조체 읽기)
- `check_task_stacks` - 태스크 스택 오버플로우 검사 (TCB 구조체 및 스택 메모리 읽기)
- `analyze_fault_post_rtos` - Post-RTOS Fault 분석 (레지스터/TCB 구조체/메모리 읽기)
- `analyze_sync_objects` - 동기화 객체 분석 (TCB 구조체 읽기)
- `check_queue_integrity` - 큐 무결성 검사 (큐 구조체 읽기)
- `analyze_scheduler` - 스케줄러 분석 (레지스터/TCB 구조체 읽기)

**실행 중에도 사용 가능한 명령어들** (심볼 테이블 확인):
- `check_rtos_symbols` - FreeRTOS 심볼 존재 여부 확인

**⚠️ 타겟별 Tailoring 필요:**
- **FreeRTOS 관련**: TCB 구조체 레이아웃, FreeRTOS 심볼 이름, FreeRTOS 설정
- **메모리 맵 관련**: 스택 경계 심볼, 메모리 레이아웃
- **MCU별 설정**: 클럭 설정 및 MPU 레지스터 (MCU별로 다를 수 있음)
- **자세한 Tailoring 가이드**: [5. Tailoring 가이드](#5-tailoring-가이드) 섹션 참조

**참고:** 각 명령어의 `help <command>`를 실행하면 상세한 사용 조건을 확인할 수 있습니다.

### 7. `cm4_smart.gs`
스마트 통합 분석 및 자동화 스크립트입니다.

**Phase 4.1: Smart Integrated Analysis**
- 스마트 Fault 분석 (`analyze_fault_smart`)
  - Pre-RTOS/Post-RTOS 자동 감지 후 적절한 분석 수행
- 스마트 스택 분석 (`analyze_stack_smart`)
  - 단계별 스택 분석 자동 선택
- 통합 시스템 분석 (`analyze_system`)
  - 전체 시스템 통합 분석 (RTOS 단계, 컨텍스트, Fault, 스택, 메모리, 태스크)

**Phase 4.2: Automated Debugging Workflow**
- 자동 디버깅 워크플로우 (`auto_debug`)
  - 시스템 상태 자동 수집
  - 일반적인 문제 패턴 검사
  - 우선순위 기반 권장 사항 제공
- 디버깅 보고서 생성 (`generate_debug_report`)
  - 8개 섹션으로 구성된 종합 보고서
  - 시스템 상태 스냅샷
  - 발견된 문제점 및 권장 해결 방안

**Phase 4.3: Professional Fault Cause Analysis**
- 전문적 Fault 원인 분석 (`diagnose_fault_cause`)
  - HardFault, MemManage Fault, BusFault, UsageFault 원인 전문 분석
  - Fault 상태 레지스터 심층 분석 (CFSR, HFSR, MMFAR, BFAR)
  - 원인 패턴 매칭 및 가능성 평가
  - 관련 메모리/레지스터 자동 분석
  - 해결 방안 자동 제시
- Fault 주소 심층 분석 (`analyze_fault_address`)
  - MMFAR/BFAR 주소 검증
  - 주소가 유효한 메모리 영역인지 확인 (Flash, SRAM, Peripheral, Invalid)
  - NULL 포인터, 초기화되지 않은 포인터, 해제된 메모리 감지
  - Alignment check
- 해결 방안 제시 (`suggest_fault_solution`)
  - Fault 타입별 우선순위 해결 방안
  - 일반 권장 사항 및 액션 플랜
- Fault 컨텍스트 복구 (`recover_fault_context`)
  - 스택 손상 정도 평가
  - 예외 스택 프레임 분석
  - 이전 실행 지점 복구 시도

**Phase 4.1.4: 고급 Fault 분석 기능 (신규)**
- Fault Location 자동 표시 (`show_fault_location`)
  - Stacked PC를 이용한 소스 코드 위치 자동 표시
  - 심볼 정보, 소스 코드, 디스어셈블리 자동 조회
- Fault Address 주변 메모리 덤프 (`dump_fault_address`)
  - MMFAR/BFAR 주소 주변 메모리 자동 덤프
  - 메모리 영역 자동 식별 (Flash/SRAM/Peripheral)
- Imprecise Bus Fault 분석 (`analyze_imprecise_fault`)
  - Imprecise bus fault 상세 분석
  - Stacked registers에서 가능한 fault address 추출

**Phase 4.1.5: Exception Priority 및 Nesting 분석 (신규)**
- Exception Priority Escalation 분석 (`analyze_exception_escalation`)
  - ICSR, HFSR 레지스터 분석
  - HardFault로 escalation된 원인 분석
- Interrupt Priority와 Fault 관계 분석 (`analyze_interrupt_priority_fault`)
  - BASEPRI, PRIMASK, FAULTMASK 상태 확인
  - Fault와 interrupt priority 관계 분석
- Exception Nesting Depth 분석 (`analyze_exception_nesting`)
  - 스택에서 EXC_RETURN 패턴 검색
  - Exception nesting depth 계산

**Phase 4.1.6: 자동 로깅 기능 (신규)**
- 자동 로깅 활성화/비활성화 (`enable_fault_logging`, `disable_fault_logging`)
- 종합 Fault 정보 로깅 (`log_fault_info`)
  - 모든 fault 분석 결과를 한 번에 로깅
  - MMFAR/BFAR 분석, MPU 설정 등 포함

**Phase 4.1.7: DWT (Data Watchpoint and Trace) 지원 (신규)**
- DWT 설정 확인 및 분석 (`analyze_dwt_config`)
  - DWT Control Register 분석
  - DWT Cycle Counter 확인
  - Comparator 개수 및 상태 확인
- DWT Comparator 설정 확인 (`show_dwt_comparator`)
  - 특정 Comparator의 COMP, MASK, FUNCTION 레지스터 분석
  - Watchpoint 활성화 상태 확인

**Phase 4.1.8: 자동 Breakpoint on Fault (신규)**
- Fault 핸들러 자동 Breakpoint 설정 (`auto_breakpoint_on_fault`)
  - 모든 fault 핸들러에 breakpoint 설정
  - Fault 발생 시 자동 분석 수행
  - MemManage Fault 시 MPU 설정 확인 포함
  - BusFault 시 Imprecise fault 분석 포함
- 자동 Breakpoint 비활성화 (`disable_auto_breakpoint_on_fault`)

**명령어 사용 조건:**

**타겟이 멈춰 있어야 하는 명령어들** (레지스터/메모리 읽기):
- `analyze_fault_smart` - 스마트 Fault 분석
- `analyze_stack_smart` - 스마트 스택 분석
- `analyze_system` - 통합 시스템 분석
- `auto_debug` - 자동 디버깅 워크플로우
- `generate_debug_report` - 디버깅 보고서 생성
- `diagnose_fault_cause` - 전문적 Fault 원인 분석
- `analyze_fault_address` - Fault 주소 심층 분석
- `suggest_fault_solution` - 해결 방안 제시
- `recover_fault_context` - Fault 컨텍스트 복구
- `show_fault_location` - Fault Location 자동 표시
- `dump_fault_address` - Fault Address 주변 메모리 덤프
- `analyze_imprecise_fault` - Imprecise Bus Fault 분석
- `analyze_exception_escalation` - Exception Priority Escalation 분석
- `analyze_interrupt_priority_fault` - Interrupt Priority와 Fault 관계 분석
- `analyze_exception_nesting` - Exception Nesting Depth 분석
- `enable_fault_logging`, `disable_fault_logging` - 자동 로깅 활성화/비활성화
- `log_fault_info` - 종합 Fault 정보 로깅
- `analyze_dwt_config` - DWT 설정 확인 및 분석
- `show_dwt_comparator` - DWT Comparator 설정 확인
- `auto_breakpoint_on_fault` - Fault 핸들러 자동 Breakpoint 설정
- `disable_auto_breakpoint_on_fault` - 자동 Breakpoint 비활성화

**참고:** 각 명령어의 `help <command>`를 실행하면 상세한 사용 조건을 확인할 수 있습니다.

### 8. `cm4_performance.gs`
메모리 및 성능 분석, 실시간 모니터링 스크립트입니다.

**Phase 5: Memory and Performance Analysis**

**5.1 FreeRTOS 메모리 분석**
- FreeRTOS 메모리 분석 (`analyze_memory_freertos`)
  - 힙 상태 (xPortGetFreeHeapSize 사용 가이드)
  - 힙 관리자 타입 확인 방법 (heap_1/2/3/4/5)
  - 힙 블록 구조 분석 가이드
  - 할당/해제 불일치 감지 방법
- 메모리 누수 감지 (`detect_memory_leak_freertos`)
  - pvPortMalloc/vPortFree 호출 추적
  - Breakpoint 설정 가이드
  - 할당 리스트 관리 방법
- 힙 무결성 검사 (`check_heap_integrity`)
  - 힙 구조 검증 방법
  - 블록 헤더 검증
  - 손상된 블록 감지 패턴

**5.2 인터럽트 성능 분석**
- 인터럽트 성능 분석 (`analyze_interrupts_freertos`)
  - 인터럽트 발생 빈도 측정 방법
  - 인터럽트 핸들러 실행 시간 측정
  - 인터럽트 지연 시간 분석
  - FromISR API 호출 검증
  - 크리티컬 섹션 진입 시간 측정
- 인터럽트 우선순위 검증 (`check_interrupt_priority`)
  - configMAX_SYSCALL_INTERRUPT_PRIORITY 준수 확인
  - 우선순위 충돌 감지
  - SHPR/NVIC IPR 레지스터 분석 방법

**5.3 실행 경로 추적**
- 실행 경로 추적 (`trace_execution_path_freertos`)
  - 태스크 전환 추적 (vTaskSwitchContext)
  - 태스크 상태 변화 추적
  - 인터럽트 진입/복귀 추적
  - 실행 시간 분석 가이드

**Phase 6: Real-time Monitoring**

**6.1 실시간 모니터링**
- FreeRTOS 실시간 모니터링 (`monitor_runtime_freertos`)
  - 태스크 상태 모니터링
  - 메모리 사용량 모니터링
  - 성능 메트릭 수집
  - 주기적 상태 업데이트 (snapshot 기능)
- 태스크 성능 모니터링 (`monitor_task_performance`)
  - CPU 사용률 추적
  - 실행 시간 측정
  - 대기 시간 분석
  - 컨텍스트 스위치 카운트

**6.2 이벤트 로깅**
- 디버깅 이벤트 로깅 (`log_events`)
  - Fault 발생 로그 (HardFault, MemManage, BusFault, UsageFault)
  - 태스크 전환 로그
  - 메모리 할당/해제 로그
  - 인터럽트 발생 로그

**명령어 사용 조건:**

**타겟이 멈춰 있어야 하는 명령어들** (레지스터/메모리 읽기):
- `analyze_memory_freertos` - FreeRTOS 메모리 분석
- `check_heap_integrity` - 힙 무결성 검사
- `analyze_interrupts_freertos` - 인터럽트 성능 분석
- `check_interrupt_priority` - 인터럽트 우선순위 검증
- `monitor_runtime_freertos snapshot` - 런타임 스냅샷

**실행 중에도 사용 가능한 명령어들** (디버거 설정):
- `detect_memory_leak_freertos` - 메모리 누수 감지 (breakpoint 설정)
- `trace_execution_path_freertos` - 실행 경로 추적 (breakpoint 설정)
- `monitor_runtime_freertos start/stop/status` - 모니터링 제어
- `monitor_task_performance` - 태스크 성능 모니터링 (breakpoint 설정)
- `log_events` - 이벤트 로깅 (breakpoint 설정)

**⚠️ 타겟별 Tailoring 필요:**
- **FreeRTOS 힙 관련**: 힙 관리 함수 (xPortGetFreeHeapSize, pvPortMalloc, vPortFree), 힙 블록 구조 오프셋 (heap_1/2/3/4/5에 따라 다름)
- **인터럽트 우선순위**: configMAX_SYSCALL_INTERRUPT_PRIORITY 심볼
- **태스크 전환**: vTaskSwitchContext 함수
- **자세한 Tailoring 가이드**: [5. Tailoring 가이드](#5-tailoring-가이드) 섹션 참조

**참고:** 각 명령어의 `help <command>`를 실행하면 상세한 사용 조건을 확인할 수 있습니다.

---

## Quick Start 가이드 (초보자용)

이 섹션은 GDB 스크립트를 처음 사용하는 초보자를 위한 빠른 시작 가이드입니다. 자세한 내용은 아래 섹션들을 참조하세요.

### 1단계: 스크립트 로드

GDB에서 스크립트를 로드합니다:

```bash
# 기본 유틸리티만 로드 (가장 기본)
(gdb) source cm4_config.gs
(gdb) source cm4_utils.gs

# 모든 스크립트 로드 (권장)
(gdb) source cm4_config.gs
(gdb) source cm4_utils.gs
(gdb) source cm4_watchpoints.gs
(gdb) source cm4_debug.gs
(gdb) source cm4_freertos.gs
(gdb) source cm4_smart.gs
(gdb) source cm4_performance.gs
```

**VS Code 사용자:** `launch.json`에 자동 로드 설정 가능 (아래 "VS Code 설정" 참조)

### 2단계: 가장 기본적인 명령어 5개

다음 5개 명령어만 알아도 기본적인 디버깅이 가능합니다:

#### 1. `status` - 전체 시스템 상태 확인
```bash
(gdb) status
```
**언제 사용:** 타겟이 멈췄을 때 현재 상태를 빠르게 확인하고 싶을 때

#### 2. `show_regs` - 레지스터 확인
```bash
(gdb) show_regs
```
**언제 사용:** 레지스터 값을 확인하고 싶을 때

#### 3. `show_fault_status` - Fault 상태 확인
```bash
(gdb) show_fault_status
```
**언제 사용:** HardFault, MemManage Fault 등이 발생했을 때

#### 4. `dump_mem` - 메모리 덤프
```bash
(gdb) dump_mem 0x20000000 64
```
**언제 사용:** 특정 메모리 영역의 내용을 확인하고 싶을 때

#### 5. `hb` - 하드웨어 Breakpoint 설정
```bash
(gdb) hb main
(gdb) hb HardFault_Handler
```
**언제 사용:** 특정 함수나 주소에서 프로그램을 멈추고 싶을 때

### 3단계: 일반적인 디버깅 시나리오

#### 시나리오 1: 프로그램이 멈췄을 때
```bash
# 1. 현재 상태 확인
(gdb) status

# 2. 레지스터 확인
(gdb) show_regs

# 3. Fault가 발생했는지 확인
(gdb) show_fault_status

# 4. 스택 확인
(gdb) show_stack
```

#### 시나리오 2: HardFault 발생 시
```bash
# 1. Fault 상태 확인
(gdb) show_fault_status

# 2. (FreeRTOS 사용 시) 자동 분석
(gdb) analyze_fault_smart

# 3. (FreeRTOS 미사용 시) 상세 분석
(gdb) diagnose_fault_cause
```

#### 시나리오 3: FreeRTOS 환경에서 문제 발생 시
```bash
# 1. FreeRTOS 단계 확인
(gdb) detect_rtos_phase

# 2. 현재 컨텍스트 확인
(gdb) detect_context

# 3. 현재 태스크 확인
(gdb) get_current_task

# 4. 통합 분석
(gdb) analyze_fault_smart
```

### 4단계: 다음 단계

기본 명령어를 익혔다면 다음을 학습하세요:

1. **Watchpoint 사용하기**
   - 변수 변경 감지: `watch_var`, `watch_value`
   - 스택 오버플로우 감지: `watch_stack_overflow`
   - 자세한 내용: [주요 사용 예제 - Watchpoint](#주요-사용-예제) 섹션 참조

2. **함수 추적하기**
   - 함수 진입 추적: `trace_enter <함수명>`
   - 함수 반환 추적: `trace_return <함수명>`
   - 자세한 내용: [함수 호출 추적](#함수-호출-추적) 섹션 참조

3. **FreeRTOS 분석 도구 사용하기**
   - 태스크 분석: `show_tasks`, `analyze_tasks`, `show_task_info`
   - 스택 분석: `check_task_stacks`
   - 자세한 내용: [FreeRTOS 환경 감지 가이드](#freertos-환경-감지-가이드-cm4_freertosgs) 섹션 참조

4. **자동 진단 사용하기**
   - 자동 디버깅: `auto_debug`
   - 보고서 생성: `generate_debug_report`
   - 자세한 내용: [Phase 4: 스마트 통합 분석](#12-phase-4-스마트-통합-분석-및-자동화) 섹션 참조

### VS Code 설정 (선택사항)

VS Code를 사용하는 경우, `launch.json`에 다음을 추가하면 디버깅 세션 시작 시 자동으로 스크립트가 로드됩니다:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Cortex Debug",
            "type": "cortex-debug",
            "request": "launch",
            "servertype": "jlink",
            "device": "STM32F407VE",
            "interface": "swd",
            "gdbPath": "arm-none-eabi-gdb",
            "gdbCommands": [
                "target remote localhost:3333",
                "source ${workspaceFolder}/cm4_config.gs",
                "source ${workspaceFolder}/cm4_utils.gs",
                "source ${workspaceFolder}/cm4_watchpoints.gs",
                "source ${workspaceFolder}/cm4_debug.gs",
                "source ${workspaceFolder}/cm4_freertos.gs",
                "source ${workspaceFolder}/cm4_smart.gs",
                "source ${workspaceFolder}/cm4_performance.gs",
                "monitor reset halt",
                "load",
                "monitor reset halt"
            ]
        }
    ]
}
```

### 자주 묻는 질문 (FAQ)

**Q: 모든 스크립트를 로드해야 하나요?**  
A: 아니요. 필요한 것만 로드해도 됩니다. 기본적으로는 `cm4_config.gs`와 `cm4_utils.gs`만 로드해도 충분합니다. 단, `cm4_config.gs`는 다른 스크립트들이 설정 변수를 사용하므로 먼저 로드하는 것을 권장합니다.

**Q: FreeRTOS를 사용하지 않는데 `cm4_freertos.gs`를 로드해야 하나요?**  
A: 아니요. FreeRTOS를 사용하지 않으면 로드할 필요가 없습니다.

**Q: 명령어를 잊었어요.**  
A: `help <명령어>`로 도움말을 확인하거나, 스크립트 로드 시 표시되는 초기화 메시지를 참조하세요.

**Q: 오류가 발생했어요.**  
A: 먼저 [Tailoring 가이드](#5-tailoring-가이드)를 확인하세요. 타겟별 설정이 필요할 수 있습니다.

### 더 알아보기

- **상세한 사용 예제:** [주요 사용 예제](#주요-사용-예제) 섹션
- **타겟별 설정:** [Tailoring 가이드](#5-tailoring-가이드) 섹션
- **개발 환경 설정:** [개발 환경 설정](#개발-환경-설정) 섹션
- **전체 함수 목록:** 각 파일의 초기화 메시지 또는 `help` 명령어

---

## 개발 환경 설정

### Linux (Ubuntu) 환경

#### 필수 도구 설치

```bash
# ARM GCC 툴체인 설치
sudo apt update
sudo apt install -y gcc-arm-none-eabi binutils-arm-none-eabi

# OpenOCD 설치
sudo apt install -y openocd

# 또는 최신 버전을 소스에서 빌드
# git clone https://github.com/openocd-org/openocd.git
# cd openocd
# ./bootstrap
# ./configure --enable-jlink
# make
# sudo make install

# J-Link 드라이버 설치 (SEGGER 공식 사이트에서 다운로드)
# https://www.segger.com/downloads/jlink/
# wget https://www.segger.com/downloads/jlink/JLink_Linux_x86_64.deb
# sudo dpkg -i JLink_Linux_x86_64.deb
```

#### udev 규칙 설정 (J-Link 인식용)

```bash
# J-Link 장치 권한 설정
sudo tee /etc/udev/rules.d/99-jlink.rules << EOF
SUBSYSTEM=="usb", ATTR{idVendor}=="1366", ATTR{idProduct}=="0101", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="1366", ATTR{idProduct}=="0102", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="1366", ATTR{idProduct}=="0103", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="1366", ATTR{idProduct}=="0104", MODE="0666", GROUP="plugdev"
SUBSYSTEM=="usb", ATTR{idVendor}=="1366", ATTR{idProduct}=="0105", MODE="0666", GROUP="plugdev"
EOF

# 사용자를 plugdev 그룹에 추가
sudo usermod -a -G plugdev $USER

# udev 규칙 재로드
sudo udevadm control --reload-rules
sudo udevadm trigger

# 로그아웃 후 다시 로그인하거나 다음 명령어로 그룹 변경 적용
newgrp plugdev
```

#### VS Code 확장 설치

```bash
# VS Code 확장 설치 (선택사항 - VS Code UI에서도 가능)
code --install-extension marus25.cortex-debug
code --install-extension ms-vscode.cpptools
```

#### 경로 확인

```bash
# ARM GCC 경로 확인
which arm-none-eabi-gcc
arm-none-eabi-gcc --version

# OpenOCD 경로 확인
which openocd
openocd --version

# J-Link 경로 확인 (일반적으로 /opt/SEGGER/JLink)
ls -la /opt/SEGGER/JLink/
```

### Windows 10/11 환경

#### 필수 도구 설치

1. **ARM GCC 툴체인 설치**
   - 공식 사이트에서 다운로드: https://developer.arm.com/downloads/-/gnu-rm
   - 설치 후 환경 변수 PATH에 추가:
     - 예: `C:\Program Files (x86)\GNU Arm Embedded Toolchain\10 2021.10\bin`
   - 또는 Chocolatey 사용:
     ```powershell
     choco install gcc-arm-embedded
     ```

2. **OpenOCD 설치**
   - 공식 사이트에서 다운로드: https://github.com/openocd-org/openocd/releases
   - 또는 Chocolatey 사용:
     ```powershell
     choco install openocd
     ```
   - 설치 후 환경 변수 PATH에 추가:
     - 예: `C:\OpenOCD\bin`

3. **J-Link 드라이버 설치**
   - SEGGER 공식 사이트에서 다운로드: https://www.segger.com/downloads/jlink/
   - J-Link Windows용 설치 프로그램 실행
   - 기본 설치 경로: `C:\Program Files\SEGGER\JLink`

#### 환경 변수 설정

Windows 환경 변수 설정 (PowerShell 관리자 권한):

```powershell
# 사용자 환경 변수에 PATH 추가
[Environment]::SetEnvironmentVariable(
    "Path",
    [Environment]::GetEnvironmentVariable("Path", "User") + ";C:\Program Files (x86)\GNU Arm Embedded Toolchain\10 2021.10\bin;C:\OpenOCD\bin",
    "User"
)
```

또는 시스템 속성에서:
1. `Win + R` → `sysdm.cpl` → 고급 탭
2. 환경 변수 버튼 클릭
3. 사용자 변수의 Path 선택 후 편집
4. ARM GCC와 OpenOCD 경로 추가

#### VS Code 확장 설치

VS Code에서 다음 확장을 설치:
- Cortex-Debug (marus25.cortex-debug)
- C/C++ (ms-vscode.cpptools)

또는 VS Code 터미널에서:
```powershell
code --install-extension marus25.cortex-debug
code --install-extension ms-vscode.cpptools
```

#### 경로 확인

PowerShell에서:

```powershell
# ARM GCC 경로 확인
Get-Command arm-none-eabi-gcc
arm-none-eabi-gcc --version

# OpenOCD 경로 확인
Get-Command openocd
openocd --version

# J-Link 경로 확인
Test-Path "C:\Program Files\SEGGER\JLink\JLink.exe"
```

## VS Code 설정

### Linux (Ubuntu) 환경

프로젝트 루트에 `.vscode/launch.json` 파일을 생성합니다:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Cortex Debug (Linux)",
            "type": "cortex-debug",
            "request": "launch",
            "servertype": "jlink",
            "device": "STM32F4xx",
            "interface": "swd",
            "gdbPath": "/usr/bin/arm-none-eabi-gdb",
            "openOCDPath": "/usr/bin/openocd",
            "jlinkPath": "/opt/SEGGER/JLink/JLinkGDBServerCLExe",
            "cwd": "${workspaceFolder}",
            "executable": "${workspaceFolder}/build/your_project.elf",
            "runToEntryPoint": "main",
            "configFiles": [
                "interface/jlink.cfg",
                "target/stm32f4x.cfg"
            ],
            "gdbCommands": [
                "target remote localhost:3333",
                "source ${workspaceFolder}/cm4_utils.gs",
                "source ${workspaceFolder}/cm4_watchpoints.gs",
                "source ${workspaceFolder}/cm4_debug.gs",
                "source ${workspaceFolder}/cm4_freertos.gs",
                "init_debug",
                "monitor reset halt",
                "load",
                "monitor reset halt"
            ],
            "postRestartCommands": [
                "break HardFault_Handler",
                "break MemManage_Handler",
                "break BusFault_Handler",
                "break UsageFault_Handler"
            ],
            "preLaunchTask": "build",
            "postDebugTask": "cleanup"
        }
    ]
}
```

**Linux 경로 예시:**
- GDB: `/usr/bin/arm-none-eabi-gdb` 또는 `/usr/local/bin/arm-none-eabi-gdb`
- OpenOCD: `/usr/bin/openocd` 또는 `/usr/local/bin/openocd`
- J-Link: `/opt/SEGGER/JLink/JLinkGDBServerCLExe`

### Windows 10/11 환경

프로젝트 루트에 `.vscode/launch.json` 파일을 생성합니다:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Cortex Debug (Windows)",
            "type": "cortex-debug",
            "request": "launch",
            "servertype": "jlink",
            "device": "STM32F4xx",
            "interface": "swd",
            "gdbPath": "C:\\Program Files (x86)\\GNU Arm Embedded Toolchain\\10 2021.10\\bin\\arm-none-eabi-gdb.exe",
            "openOCDPath": "C:\\OpenOCD\\bin\\openocd.exe",
            "jlinkPath": "C:\\Program Files\\SEGGER\\JLink\\JLinkGDBServerCL.exe",
            "cwd": "${workspaceFolder}",
            "executable": "${workspaceFolder}\\build\\your_project.elf",
            "runToEntryPoint": "main",
            "configFiles": [
                "interface/jlink.cfg",
                "target/stm32f4x.cfg"
            ],
            "gdbCommands": [
                "target remote localhost:3333",
                "source ${workspaceFolder}/cm4_utils.gs",
                "source ${workspaceFolder}/cm4_watchpoints.gs",
                "source ${workspaceFolder}/cm4_debug.gs",
                "source ${workspaceFolder}/cm4_freertos.gs",
                "init_debug",
                "monitor reset halt",
                "load",
                "monitor reset halt"
            ],
            "postRestartCommands": [
                "break HardFault_Handler",
                "break MemManage_Handler",
                "break BusFault_Handler",
                "break UsageFault_Handler"
            ],
            "preLaunchTask": "build",
            "postDebugTask": "cleanup"
        }
    ]
}
```

**Windows 경로 예시:**
- GDB: `C:\Program Files (x86)\GNU Arm Embedded Toolchain\10 2021.10\bin\arm-none-eabi-gdb.exe`
- OpenOCD: `C:\OpenOCD\bin\openocd.exe`
- J-Link: `C:\Program Files\SEGGER\JLink\JLinkGDBServerCL.exe`

**참고:** Windows에서 경로는 백슬래시(`\`)를 이스케이프하거나 슬래시(`/`)를 사용할 수 있습니다.

**설정 옵션 설명:**

1. **`runToEntryPoint: "main"`**
   - 디버깅 시작 시 자동으로 main 함수로 실행하여 중단합니다.
   - 이 옵션이 있으면 `break main` 명령어가 불필요합니다.
   - Cortex-Debug extension이 자동으로 처리합니다.

2. **`gdbCommands`**
   - 디버깅 세션이 시작될 때 한 번만 실행되는 명령어들입니다.
   - GDB 서버 연결, 스크립트 로드, 초기 리셋 및 로드 작업을 포함합니다.
   - **실행 순서 권장:**
     1. `target remote` - GDB 서버 연결
     2. `source` - GDB 스크립트 로드 (순서: config → utils → watchpoints → debug → freertos → smart → performance)
     3. `init_debug` - 디버깅 세션 초기화 (스크립트 로드 후 필수)
     4. `monitor reset halt` - 타겟 리셋 및 정지
     5. `load` - 프로그램 로드
     6. `monitor reset halt` - 로드 후 재리셋
   - **`init_debug`**: `cm4_debug.gs`에 정의된 디버깅 세션 초기화 함수입니다.
     - 출력 형식 설정 (pretty print, array 출력, array-indexes 등)
     - 임베디드 디버깅 환경 설정 (pagination off, confirm off, remotetimeout 등)
     - 시스템 정보 및 초기 레지스터 상태를 자동으로 표시
     - 스크립트 로드 후, 타겟 연결 후에 실행되도록 배치해야 합니다.

3. **`postRestartCommands`**
   - 타겟이 재시작될 때마다 자동으로 실행되는 명령어들입니다.
   - Exception fault handler breakpoint들을 여기에 설정하면, 타겟이 재시작될 때마다 자동으로 breakpoint가 설정됩니다.
   - 이는 프로그램 실행 중 fault가 발생할 때 자동으로 중단되도록 보장합니다.

**Breakpoint 설정 설명:**
- `runToEntryPoint: "main"`: 프로그램 시작 시 main 함수에서 자동으로 중단됩니다 (breakpoint 명령어 불필요).
- `postRestartCommands`의 `break HardFault_Handler`: Hard Fault 발생 시 핸들러에서 중단됩니다.
- `postRestartCommands`의 `break MemManage_Handler`: Memory Management Fault 발생 시 핸들러에서 중단됩니다.
- `postRestartCommands`의 `break BusFault_Handler`: Bus Fault 발생 시 핸들러에서 중단됩니다.
- `postRestartCommands`의 `break UsageFault_Handler`: Usage Fault 발생 시 핸들러에서 중단됩니다.

**참고:**
- 프로젝트에서 사용하는 핸들러 함수 이름이 다를 수 있습니다. 예를 들어:
  - `HardFault_Handler` 대신 `HardFaultHandler` 또는 `hard_fault_handler`를 사용할 수 있습니다.
  - `MemManage_Handler` 대신 `MemManageFault_Handler`를 사용할 수 있습니다.
  - 실제 프로젝트의 벡터 테이블이나 핸들러 함수 이름을 확인하여 적절히 수정하세요.
- `runToEntryPoint`를 사용하지 않고 수동으로 `break main`을 설정하려면, `gdbCommands`에 `break main`을 추가하고 `runToEntryPoint`를 제거하거나 빈 문자열로 설정하세요.

### GDB 스크립트 로드 (대화형 세션)

#### Linux (Ubuntu)

터미널에서 GDB 세션 시작:

```bash
# GDB 시작
arm-none-eabi-gdb your_project.elf

# 또는 OpenOCD 서버 연결 시
arm-none-eabi-gdb -ex "target remote localhost:3333" your_project.elf

# GDB 스크립트 로드
(gdb) source cm4_config.gs
(gdb) source cm4_utils.gs
(gdb) source cm4_watchpoints.gs
(gdb) source cm4_debug.gs
(gdb) source cm4_freertos.gs
(gdb) source cm4_smart.gs
(gdb) source cm4_performance.gs
```

#### Windows 10/11

PowerShell 또는 CMD에서:

```powershell
# GDB 시작
& "C:\Program Files (x86)\GNU Arm Embedded Toolchain\10 2021.10\bin\arm-none-eabi-gdb.exe" your_project.elf

# 또는 OpenOCD 서버 연결 시
& "C:\Program Files (x86)\GNU Arm Embedded Toolchain\10 2021.10\bin\arm-none-eabi-gdb.exe" -ex "target remote localhost:3333" your_project.elf

# GDB 스크립트 로드
(gdb) source cm4_config.gs
(gdb) source cm4_utils.gs
(gdb) source cm4_watchpoints.gs
(gdb) source cm4_debug.gs
(gdb) source cm4_freertos.gs
(gdb) source cm4_smart.gs
(gdb) source cm4_performance.gs
```

**스크립트 로드 순서:**
1. `cm4_config.gs` - 설정 파일 (가장 먼저 로드, 다른 스크립트들이 설정 변수 사용)
2. `cm4_utils.gs` - 기본 유틸리티 (다른 스크립트의 의존성)
3. `cm4_watchpoints.gs` - Watchpoint 관리 (cm4_utils.gs 의존)
4. `cm4_debug.gs` - 고급 디버깅 기능
5. `cm4_freertos.gs` - FreeRTOS 환경 감지 및 분석 (Phase 1-3, cm4_config.gs 설정 사용)
6. `cm4_smart.gs` - 스마트 통합 분석 및 자동화 (Phase 4, cm4_config.gs 설정 사용)
7. `cm4_performance.gs` - 메모리 및 성능 분석, 실시간 모니터링 (Phase 5-6)

경로에 공백이 있는 경우 따옴표로 감싸야 합니다.

## 주요 사용 예제

### 1. 레지스터 확인
```
(gdb) show_regs
(gdb) show_regs_hex
```

### 2. 하드웨어 Breakpoint 설정
```
(gdb) hb main
(gdb) chb critical_section r0 == 0x1234
```

### 3. Watchpoint 설정
```
(gdb) watch_var my_counter
(gdb) watch_array buffer 10
(gdb) watch_if counter counter > 100
(gdb) watch_addr 0x20000000
(gdb) rwatch_var global_data
(gdb) awatch_var shared_buffer
```

**주의사항:**
- Cortex-M4는 일반적으로 4개의 하드웨어 watchpoint만 지원합니다.
- `info watchpoints`로 현재 설정된 watchpoint 개수를 확인하세요.
- 하드웨어 watchpoint 제한을 초과하면 GDB가 오류를 표시합니다.

### 4. 메모리 덤프
```
# SRAM 덤프 (일반적인 Cortex-M4 SRAM 시작 주소: 0x20000000)
(gdb) dump_mem 0x20000000 64

# Flash 덤프 (일반적인 Cortex-M4 Flash 시작 주소: 0x08000000)
(gdb) dump_mem 0x08000000 512

# Peripheral 레지스터 덤프 (일반적인 Peripheral 시작 주소: 0x40000000)
(gdb) dump_mem 0x40000000 256
```

**주요 특징:**
- 크기 기반 자동 형식 선택으로 효율성 향상
  - 1-3 바이트: Byte 형식 (8-bit, ASCII 포함)
  - 4-15 바이트: Halfword 형식 (16-bit)
  - 16+ 바이트: Word 형식 (32-bit)
- 홀수 바이트 및 나머지 바이트 자동 처리
- 모든 바이트를 정확히 읽음 (누락 없음)

**출력 예시:**
```
# 64바이트 덤프 (Word 형식 자동 선택)
=== Memory: 0x20000000 (64 bytes) ===
0x20000000:     0x44434241    0x48474645    0x4c4b4a49    0x504f4e4d
0x20000010:     0x54535251    0x58575655    0x5c5b5a59    0x605f5e5d
...

# 5바이트 덤프 (Halfword + Byte 형식)
=== Memory: 0x20000000 (5 bytes) ===
0x20000000:     0x4241    0x4443
Last byte:
0x20000004:     0x45    E
```

### 5. 예외 상태 확인
```
(gdb) show_exception
(gdb) show_vector_table
```

### 6. MPU (Memory Protection Unit) 설정 확인
```
(gdb) analyze_mpu_config
```

**사용 시나리오:**
- MemManage Fault 발생 시 MPU 설정 확인
- Fault address가 MPU 영역 밖인지 확인
- MPU 권한 설정 오류 확인

**출력 예시:**
```
=== MPU Configuration Analysis ===
MPU: Present
  Data regions: 8
  Instruction regions: 0

MPU_CTRL (0xE000ED94) = 0x00000005
  ENABLE = 1 (MPU enabled)
  HFNMIENA = 1 (HardFault/NMI enable)
  PRIVDEFENA = 0 (Privileged default memory map enable)

Active MPU Regions:
  Region 0: Base=0x20000000 Size=32768 bytes
    Enable=1 Valid=1
    AP (Access Permission): Full access (Privileged/User)
    XN (Execute Never): Enabled
    Cache: TEX=0 C=0 B=0 S=0
```

### 6. System Control Block (SCB) 레지스터 확인
```
(gdb) show_scb
(gdb) show_systick
(gdb) show_fault_status
```

**주의:** `show_scb`와 `show_fault_status`는 PSR 레지스터의 IPSR 필드에서 현재 ISR_NUMBER를 확인하여 해당 Fault 정보만 표시합니다.
- ISR_NUMBER = 3: HardFault 정보 표시
- ISR_NUMBER = 4: MemManage Fault 정보 표시
- ISR_NUMBER = 5: BusFault 정보 표시
- ISR_NUMBER = 6: UsageFault 정보 표시

Fault 핸들러에서 breakpoint가 걸렸을 때 사용하면 해당 Fault의 상세 정보를 확인할 수 있습니다.

### 7. GDB 서버 연결 관리

GDB 서버에 문제가 발생했을 때 연결 상태를 확인하고 재연결할 수 있습니다.

#### 7.1 연결 상태 확인 (`check_connection`)

```bash
(gdb) check_connection
```

**출력 예시:**
```
=== Connection Status ===
PC = 0x08001234
Connection: Active
```

#### 7.2 타겟 재연결 (`reconnect_target`)

GDB 서버가 실행 중일 때 재연결을 시도합니다.

```bash
(gdb) reconnect_target
```

**동작:**
1. 현재 타겟에서 detach
2. `localhost:3333`으로 재연결 시도
3. 연결 상태 확인

**주의사항:**
- GDB 서버가 실행 중이어야 합니다.
- 서버가 실행되지 않은 경우 수동으로 서버를 시작해야 합니다.

#### 7.3 서버 재시작 가이드 (`restart_server`)

GDB 서버를 재시작하는 방법을 안내합니다.

```bash
(gdb) restart_server
```

**안내 내용:**
- 타겟 연결 해제 방법
- OpenOCD/J-Link 서버 종료 방법
- 서버 재시작 방법
- 재연결 방법

**참고:** GDB 스크립트는 서버 프로세스를 직접 kill/재시작할 수 없습니다. 수동으로 서버를 재시작해야 합니다.

#### 7.4 서버 종료 (`shutdown_server`)

OpenOCD 서버를 종료합니다 (OpenOCD의 `monitor shutdown` 지원 시).

```bash
(gdb) shutdown_server
```

**동작:**
- OpenOCD에 `monitor shutdown` 명령 전송
- J-Link의 경우 수동 종료 필요

**주의사항:**
- OpenOCD에서만 작동할 수 있습니다.
- J-Link GDB Server의 경우 수동으로 종료해야 합니다.

**사용 시나리오:**

1. **연결 문제 발생 시:**
   ```bash
   (gdb) check_connection
   # 연결이 끊어진 경우
   (gdb) reconnect_target
   ```

2. **서버 재시작이 필요한 경우:**
   ```bash
   (gdb) restart_server
   # 안내에 따라 수동으로 서버 재시작
   (gdb) reconnect_target
   ```

3. **서버 종료:**
   ```bash
   (gdb) shutdown_server
   # 서버가 종료되면 수동으로 재시작
   ```

### 8. 스택 오버플로우 감지
```
(gdb) watch_stack_overflow 0x20001000
```

**주의사항:**
- `cm4_utils.gs`의 `show_stack`과 `show_regs` 함수가 필요합니다.
- 스크립트를 로드할 때 `cm4_utils.gs`를 먼저 로드하세요.
- FreeRTOS를 사용하는 경우 `cm4_freertos.gs`도 로드하세요.

### 9. 함수 호출 추적
```
(gdb) trace_function my_function
(gdb) trace_enter handler_function
```

### 10. 디버깅 세션 초기화
```
(gdb) init_debug
```

### 11. FreeRTOS 환경 감지 및 컨텍스트 분석

#### 11.1 Phase 1: 기본 감지 및 컨텍스트 분석
```
# FreeRTOS 단계 감지
(gdb) detect_rtos_phase

# 컨텍스트 감지
(gdb) detect_context

# 현재 태스크 정보 (Post-RTOS)
(gdb) get_current_task

# 활성 스택 포인터 분석
(gdb) get_active_stack
```

**출력 예시:**
```
=== Phase Detection ===
pxCurrentTCB = 0x20001234
Status: Post-RTOS (FreeRTOS running)
```

**주의사항:**
- ⚠️ **타겟별 Tailoring 필요**: TCB 구조체 오프셋, 링커 스크립트 심볼 등은 프로젝트에 맞게 조정해야 합니다.
  - 자세한 Tailoring 가이드: [5. Tailoring 가이드](#5-tailoring-가이드) 섹션 참조
- `get_current_task`는 FreeRTOS가 시작된 후(Post-RTOS)에만 유효합니다.
- TCB 구조체 레이아웃은 FreeRTOS 버전에 따라 다르므로 `ptype /o tskTCB`로 확인하세요.

#### 11.2 Phase 2: Pre-RTOS 분석 도구
```
# Pre-RTOS Fault 분석 (Fault 핸들러에서 breakpoint가 걸렸을 때)
(gdb) analyze_fault_pre_rtos

# 초기화 순서 검증
(gdb) verify_init_sequence

# 하드웨어 설정 확인
(gdb) check_hardware_config

# Pre-RTOS 스택 분석
(gdb) analyze_stack_pre_rtos
```

**출력 예시 (analyze_fault_pre_rtos):**
```
=== Pre-RTOS Fault Analysis ===
Phase: Pre-RTOS

Fault: HardFault
CFSR (0xE000ED28) = 0x00008200
HFSR (0xE000ED2C) = 0x40000000
  FORCED = 1
  BFAR = 0x20001000

MSP = 0x20001000

Call stack:
#0  HardFault_Handler () at fault.c:50
#1  <signal handler called>
#2  0x08001234 in init_hardware () at init.c:100
#3  0x08001100 in main () at main.c:25
```

**주의사항:**
- ⚠️ **타겟별 Tailoring 필요**: 스택 경계 심볼(`_estack`)은 링커 스크립트에 따라 다를 수 있습니다.
  - 자세한 Tailoring 가이드: [5. Tailoring 가이드](#5-tailoring-가이드) 섹션 참조
- 클럭 설정 및 MPU 레지스터는 MCU별로 다를 수 있습니다 (데이터시트 참조).
- Phase 2 함수들은 Pre-RTOS 환경에서 사용하도록 설계되었습니다.

#### 11.3 Phase 3: Post-RTOS 분석 도구
```
# 모든 태스크를 테이블 형식으로 표시 (Simple 모드, 기본값)
(gdb) show_tasks
(gdb) show_tasks simple

# 모든 태스크를 테이블 형식으로 표시 (Rich 모드 - STACK(USED/SIZE), PC, SP, runtime 포함)
(gdb) show_tasks rich

# 태스크 분석
(gdb) analyze_tasks

# 특정 태스크 상세 정보
(gdb) show_task_info 0x20001234
(gdb) show_task_info $pxCurrentTCB_value

# 태스크 스택 오버플로우 검사
(gdb) check_task_stacks

# Post-RTOS Fault 분석 (Fault 핸들러에서 breakpoint가 걸렸을 때)
(gdb) analyze_fault_post_rtos

# 동기화 객체 분석
(gdb) analyze_sync_objects

# 큐 무결성 검사
(gdb) check_queue_integrity 0x20002000

# 스케줄러 분석
(gdb) analyze_scheduler
```

**출력 예시 (analyze_tasks):**
```
=== Task Analysis (All Tasks) ===
FreeRTOS is running (Post-RTOS phase).
Current task TCB: 0x20001234

--- Current Task (pxCurrentTCB) ---
TCB Address: 0x20001234
  pxTopOfStack: 0x20001000
  Priority (offset +36, v10.x): 5
  Task Name: "MainTask"
  
  Stack Information:
    Active Stack: PSP = 0x20000FF0
    Stack Type: Task Stack (PSP)
```

**출력 예시 (analyze_fault_post_rtos):**
```
=== Post-RTOS Fault Analysis ===
Phase: Post-RTOS
Execution Mode: Handler Mode
ISR Number: 3
Stack: MSP

Current Task TCB: 0x20001234
Task Priority: 5
Task Name: "MainTask"

Fault: HardFault
CFSR (0xE000ED28) = 0x00008200
HFSR (0xE000ED2C) = 0x40000000
  FORCED = 1
  BFAR = 0x20001000
```

**출력 예시 (analyze_scheduler):**
```
=== Scheduler Analysis ===
Phase: Post-RTOS
Current Task TCB: 0x20001234

Scheduler state: call xTaskGetSchedulerState()
  Returns: 0=NOT_STARTED, 1=RUNNING, 2=SUSPENDED

Interrupt state:
  PRIMASK=0x00000000 BASEPRI=0x00000000 FAULTMASK=0x00000000
```

**주의사항:**
- ⚠️ **타겟별 Tailoring 필요**: TCB 구조체 오프셋, Queue_t/EventGroup_t 구조체 레이아웃은 FreeRTOS 버전에 따라 다릅니다.
  - 자세한 Tailoring 가이드: [5. Tailoring 가이드](#5-tailoring-가이드) 섹션 참조
  - `ptype /o tskTCB`, `ptype /o Queue_t`, `ptype /o EventGroup_t`로 정확한 오프셋 확인
- Phase 3 함수들은 Post-RTOS 환경(FreeRTOS 실행 중)에서 사용하도록 설계되었습니다.
- 태스크 리스트 전체 순회는 FreeRTOS 내부 리스트 구조 이해가 필요하므로, 가이드 중심으로 제공됩니다.

## 고급 Fault 디버깅 기능 (cm4_smart.gs)

### 1. Fault Location 자동 표시

Stacked PC를 이용하여 fault 발생 위치를 자동으로 표시합니다.

```
(gdb) show_fault_location
```

**기능:**
- Exception stack frame에서 Stacked PC 읽기
- 심볼 정보 자동 조회 (`info symbol`)
- 소스 코드 위치 표시 (`list`)
- 주변 명령어 디스어셈블리 (`disassemble`)
- Fault 발생 명령어 강조

**출력 예시:**
```
=== Fault Location Analysis ===
Stacked PC = 0x08001234

PC Validation: [OK] In Flash range

Symbol Information:
0x08001234 in my_function at main.c:100

Source Code Location:
95    void my_function(int* ptr) {
96        *ptr = 42;  // <-- FAULT OCCURRED HERE
97    }

Disassembly (around fault location):
0x08001230:  push {r7, lr}
0x08001232:  sub sp, #8
0x08001234:  str r0, [r1]  <-- FAULT OCCURRED HERE
```

---

### 2. Fault Address 주변 메모리 덤프

MMFAR 또는 BFAR 주소 주변 메모리를 자동으로 덤프합니다.

```
(gdb) dump_fault_address 0x20001000
(gdb) dump_fault_address $mmfar
```

**기능:**
- Fault address 주변 64바이트 덤프 (앞뒤 32바이트)
- 메모리 영역 자동 식별 (Flash/SRAM/Peripheral)
- Fault address 위치 마커 표시
- NULL/invalid pointer 자동 감지

**출력 예시:**
```
=== Fault Address Memory Dump ===
Fault Address: 0x20001000

Memory Region:
  Region: SRAM (Data/RW)
  Range: 0x200D0000 - 0x20100000

Memory Dump (0x20001000 ± 32 bytes):
=== Memory: 0x20000FE0 (64 bytes) ===
0x20000FE0:     0x00000000    0x00000000    0x00000000    0x00000000
0x20000FF0:     0x00000000    0x00000000    0x00000000    0x00000000
0x20001000:     0xDEADBEEF    0xFFFFFFFF    0x00000000    0x00000000  <-- FAULT ADDRESS
0x20001010:     0x00000000    0x00000000    0x00000000    0x00000000
```

---

### 3. Imprecise Bus Fault 분석

Imprecise bus fault에 대한 상세 분석을 수행합니다.

```
(gdb) analyze_imprecise_fault
```

**기능:**
- Imprecise bus fault 감지 (BFSR.IMPRECISERR)
- BFAR 상태 확인 및 분석
- 최근 스택 프레임 분석
- Stacked registers에서 가능한 fault address 추출
- 디버깅 권장 사항 제공

**사용 시나리오:**
- Imprecise bus fault 발생 시
- Write buffer 관련 문제 분석
- 최근 메모리 쓰기 추적

---

### 4. Exception Priority Escalation 분석

Exception이 HardFault로 escalation된 원인을 분석합니다.

```
(gdb) analyze_exception_escalation
```

**기능:**
- ICSR 레지스터 분석 (VECTACTIVE, VECTPENDING)
- HardFault의 FORCED 비트 확인
- CFSR에서 원래 fault 확인
- Escalation 원인 분석 (handler 미활성화, FAULTMASK/BASEPRI 영향 등)

**출력 예시:**
```
=== Exception Escalation Analysis ===
ICSR (0xE000ED04) = 0x00080003
  VECTACTIVE = 3 (Active exception number)
  VECTPENDING = 0 (Pending exception number)

Fault Exception Active:
  HardFault (always highest priority)

HFSR (0xE000ED2C) = 0x40000000

Escalation Cause: FORCED (lower priority fault escalated)
  FORCED = 1: A lower priority fault was escalated to HardFault
  Original fault information is in CFSR

CFSR (0xE000ED28) = 0x00008200
  Original fault: BusFault (BFSR = 0x82)
```

---

### 5. Interrupt Priority와 Fault 관계 분석

Interrupt priority 설정과 fault 발생의 관계를 분석합니다.

```
(gdb) analyze_interrupt_priority_fault
```

**기능:**
- BASEPRI, PRIMASK, FAULTMASK 상태 확인
- NVIC Priority 확인 가이드
- Fault와 interrupt priority 관계 설명
- 현재 fault context와 priority masking 관계 분석

---

### 6. Exception Nesting Depth 분석

스택에서 exception nesting depth를 분석합니다.

```
(gdb) analyze_exception_nesting
```

**기능:**
- 스택에서 EXC_RETURN 패턴 검색
- Exception nesting depth 계산
- 각 nesting level의 EXC_RETURN 분석
- Deep nesting 경고 (3개 이상)

**출력 예시:**
```
=== Exception Nesting Analysis ===
Analyzing exception nesting from current stack...
Current SP = 0x20001000

Nesting Level 1: EXC_RETURN = 0xFFFFFFFD (current LR)
  Return to: Thread mode
  Stack: PSP
  Security: Non-secure state

Nesting Level 2: EXC_RETURN = 0xFFFFFFF9
  Stack frame at SP = 0x20001020
  Stacked PC = 0x08001234
  Return to: Handler mode
  Stack: MSP

Exception Nesting Summary:
  Total nesting depth: 2
  EXC_RETURN patterns found: 2
```

---

### 7. 자동 로깅 기능

Fault 발생 시 모든 분석 정보를 자동으로 파일에 저장합니다.

```
(gdb) enable_fault_logging
(gdb) log_fault_info
(gdb) disable_fault_logging
```

**기능:**
- `enable_fault_logging`: 로깅 활성화 (fault_log.txt)
- `log_fault_info`: 종합 fault 정보 로깅
  - 모든 fault 분석 결과를 한 번에 로깅
  - MMFAR/BFAR 분석, MPU 설정 등 포함
- `disable_fault_logging`: 로깅 비활성화

**사용 시나리오:**
- Fault 발생 시 모든 정보를 파일로 저장
- 나중에 분석하기 위해 정보 보관
- 반복적인 fault 발생 시 패턴 분석

---

### 8. DWT (Data Watchpoint and Trace) 설정 확인

DWT 설정을 확인하고 하드웨어 watchpoint 기능을 분석합니다.

```
(gdb) analyze_dwt_config
(gdb) show_dwt_comparator 0
```

**기능:**
- DWT Control Register 분석
- DWT Cycle Counter 확인
- Comparator 개수 및 상태 확인
- 특정 Comparator의 상세 설정 확인

**출력 예시:**
```
=== DWT (Data Watchpoint and Trace) Configuration ===
DWT_CTRL (0xE0001000) = 0x40000001

DWT Control Register Bits:
  CYCCNTENA = 1 (Cycle counter enable)
  NUMCOMP = 4 (Number of comparators)

DWT_CYCCNT (0xE0001004) = 0x00012345 (74565 cycles)

DWT Status: Available
  Number of comparators: 4
  DWT can be used for hardware watchpoints
```

---

### 9. 자동 Breakpoint on Fault

Fault 발생 시 자동으로 breakpoint를 설정하고 분석을 수행합니다.

```
(gdb) auto_breakpoint_on_fault
(gdb) disable_auto_breakpoint_on_fault
```

**기능:**
- 모든 fault 핸들러에 breakpoint 자동 설정
- Fault 발생 시 자동 분석 수행
- MemManage Fault 시 MPU 설정 확인 포함
- BusFault 시 Imprecise fault 분석 포함

**출력 예시:**
```
=== Automatic Breakpoint on Fault Setup ===
Setting breakpoints on fault handlers...

Checking HardFault_Handler...
  [OK] HardFault_Handler breakpoint set
Checking MemManage_Handler...
  [OK] MemManage_Handler breakpoint set
Checking BusFault_Handler...
  [OK] BusFault_Handler breakpoint set
Checking UsageFault_Handler...
  [OK] UsageFault_Handler breakpoint set

=== Setup Summary ===
HardFault breakpoint: Set
MemManage breakpoint: Set
BusFault breakpoint: Set
UsageFault breakpoint: Set

Automatic fault analysis is now enabled.
When a fault occurs, analysis will run automatically.
```

**사용 시나리오:**
- 간헐적인 fault 발생 시 자동 분석
- Fault 재현 시 자동으로 상세 정보 수집
- 디버깅 세션 시작 시 자동 설정

---

## FreeRTOS 환경 감지 가이드 (cm4_freertos.gs)

### 1. FreeRTOS 환경 감지

#### 1.1 FreeRTOS 심볼 확인 (`check_rtos_symbols`)

FreeRTOS 심볼이 프로젝트에 존재하는지 확인합니다.

```bash
(gdb) check_rtos_symbols
```

**출력 예시:**
```
=== FreeRTOS Symbol Check ===
Checking for pxCurrentTCB...
  pxCurrentTCB: 0x20000000 <pxCurrentTCB>

Checking for vTaskStartScheduler...
  vTaskStartScheduler: 0x08001234 <vTaskStartScheduler>
```

#### 1.2 FreeRTOS 단계 감지 (`detect_rtos_phase`)

FreeRTOS가 시작되었는지 자동으로 감지합니다.

```bash
(gdb) detect_rtos_phase
```

**반환값:**
- `$rtos_started = -1`: FreeRTOS 미감지 또는 프로젝트에 없음
- `$rtos_started = 0`: Pre-RTOS 단계 (FreeRTOS 미시작)
- `$rtos_started = 1`: Post-RTOS 단계 (FreeRTOS 시작됨)

**사용 예시:**
```bash
(gdb) detect_rtos_phase
(gdb) if $rtos_started == 1
  > printf "FreeRTOS is running\n"
  > end
```

### 2. 컨텍스트 감지

#### 2.1 실행 컨텍스트 감지 (`detect_context`)

현재 실행 컨텍스트를 자동으로 감지합니다.

```bash
(gdb) detect_context
```

**감지 항목:**
- Thread mode vs Handler mode (IPSR 확인)
- MSP vs PSP 스택 포인터 선택
- Pre-RTOS vs Post-RTOS 단계
- Task context vs Interrupt context

**출력 예시:**
```
=== Context Detection ===
--- Execution Mode ---
Mode: Thread Mode

--- Stack Pointer Selection ---
Active Stack: PSP (Process Stack Pointer)
  SP (PSP) = 0x20001000
  Context: Task thread (Post-RTOS)

--- FreeRTOS Phase ---
Phase: Post-RTOS (FreeRTOS started)
  Current Task TCB: 0x20001234

=== Context Summary ===
Context: Task execution (Post-RTOS)
  - Thread mode
  - PSP stack
  - Current task: 0x20001234
```

**설정되는 변수:**
- `$is_handler_mode`: 0=Thread, 1=Handler
- `$active_stack_type`: 0=MSP, 1=PSP
- `$rtos_phase`: 0=Pre-RTOS, 1=Post-RTOS

#### 2.2 현재 태스크 정보 (`get_current_task`)

현재 실행 중인 태스크의 상세 정보를 표시합니다.

```bash
(gdb) get_current_task
```

**⚠️ Tailoring 필요:**
- TCB 구조체 오프셋은 FreeRTOS 버전에 따라 다릅니다.
- `ptype /o tskTCB`로 정확한 오프셋을 확인하세요.
- FreeRTOS v9.x와 v10.x의 오프셋이 다릅니다.
- 자세한 Tailoring 가이드: [5.2.2 TCB 구조체 오프셋 확인](#522-tcb-구조체-오프셋-확인) 섹션 참조

**출력 예시:**
```
=== Current Task Information ===
Current Task TCB: 0x20001234

--- TCB Structure (attempting to read) ---
⚠️  WARNING: TCB structure layout depends on FreeRTOS version!
⚠️  These offsets are typical but MUST be verified for your version.

pxTopOfStack (offset 0): 0x20000ffc

⚠️  Testing common uxPriority offsets (verify which is correct!):
  Offset +20: 0x00000005 (5) - FreeRTOS v9.x typical
  Offset +36: 0x00000005 (5) - FreeRTOS v10.x typical
```

#### 2.3 모든 태스크 테이블 표시 (`show_tasks`)

모든 FreeRTOS 태스크를 테이블 형식으로 표시합니다. FreeRTOS 내부 리스트를 직접 순회하여 태스크 정보를 수집합니다.

```bash
(gdb) show_tasks [simple|rich]
```

**출력 모드:**
- `simple` (기본값): 기본 정보 (TID, NAME, STATE, PRI)
- `rich`: 상세 정보 (TID, NAME, STATE, PRI, STACK(USED/SIZE), PC, SP, RUNTIME)

**최대 태스크 수 제한:**
- `$CONFIG_SHOW_TASKS_MAX_TASKS` 변수로 설정 (기본값: 200)
- `cm4_config.gs` 파일에서 `set $CONFIG_SHOW_TASKS_MAX_TASKS = 200`으로 설정 가능

**사용 예시:**
```bash
# 기본 사용 (Simple 모드)
(gdb) show_tasks

# Simple 모드 명시적 지정
(gdb) show_tasks simple

# Rich 모드 (상세 정보: STACK(USED/SIZE), PC, SP, runtime 포함)
(gdb) show_tasks rich
```

**출력 예시 (Simple 모드):**
```
=== FreeRTOS Task Status Table ===

TID         NAME                STATE        PRI
----------  ----------------  ---------   ---
0x20001234  Task1             Running       5
0x20001340  Task2             Ready         3
0x20001450  Task3             Blocked       2
0x20001560  Task4             Suspended     1
0x20001670  IDLE              Ready         0

Summary: 5 tasks total | 1 Running | 2 Ready | 1 Blocked | 1 Suspended
```

**출력 예시 (Rich 모드):**
```
=== FreeRTOS Task Status Table ===

TID         NAME                STATE        PRI   STACK(USED/SIZE)   PC         SP         RUNTIME
----------  ----------------  ---------   ---   ----------------   ---------  ---------  --------
0x20001234  Task1             Running       5     120/512(392(76%))  0x08001234  0x20001000  25.50%
0x20001340  Task2             Ready         3     80/256(176(68%))   0x08001340  0x20001100  15.25%
0x20001450  Task3             Blocked       2     200/512(312(60%))  0x08001450  0x20001200  10.00%
0x20001560  Task4             Suspended     1     0/128(128(100%))   0x08001560  0x20001300  5.00%
0x20001670  IDLE              Ready         0     50/128(78(60%))    0x08001670  0x20001400  0.00%

Summary: 5 tasks total | 1 Running | 2 Ready | 1 Blocked | 1 Suspended
```

**특징:**
- 실행 중/중단 상태 모두에서 동작 가능 (메모리 직접 읽기)
- FreeRTOS 내부 리스트 직접 순회 (pxReadyTasksLists, xDelayedTaskList1/2, xSuspendedTaskList, xPendingReadyList, xTasksWaitingTermination)
- 중복 태스크 자동 제거 (같은 태스크가 여러 리스트에 있는 경우, 상태 우선순위 적용)
- 동적 우선순위 계산 (configMAX_PRIORITIES 심볼 불필요)
- 모든 태스크 상태 표시 (Running, Ready, Blocked, Suspended, Pending, Terminated)

**성능 최적화:**
- **strcmp 호출 완전 제거**: 문자열 비교를 `strlen` 기반 길이 비교로 대체하여 성능 병목 해결
  - 함수 시작 시 1회만 `strlen` 호출 (루프 밖)
  - 루프 내부에서는 숫자 플래그(`$is_rich_mode`) 비교만 사용
- **실제 타겟 검증 결과**: 약 2.5초 이내 실행 (30개 태스크 기준)
  - 최적화 전: 약 48~52초
  - 최적화 후: 약 2.5초 이내
  - **약 20배 성능 향상**
- 불필요한 조건 비교 및 디버그 출력 제거

**⚠️ 주의사항:**
- 많은 태스크가 있는 경우 `$CONFIG_SHOW_TASKS_MAX_TASKS` 값을 조정하여 성능 최적화 가능
- 최대 태스크 수는 `cm4_config.gs` 파일에서 설정 (기본값: 200)
- Rich 모드는 Simple 모드보다 더 많은 정보를 표시하므로 실행 시간이 더 걸릴 수 있음

### 3. 스택 포인터 분석

#### 3.1 활성 스택 포인터 분석 (`get_active_stack`)

현재 활성 스택 포인터를 분석합니다.

```bash
(gdb) get_active_stack
```

**분석 항목:**
- MSP vs PSP 구분
- 스택 정렬 검사 (8-byte alignment)
- 스택 경계 정보 (링커 스크립트 심볼 필요)

**⚠️ Tailoring 필요:**
- 링커 스크립트의 스택 끝 심볼 이름 확인 필요 (`_estack` 또는 대체 심볼)
- 링커 스크립트(.ld 파일)에서 실제 심볼 이름 확인
- 자세한 Tailoring 가이드: [5.3.1 스택 경계 심볼 확인](#531-스택-경계-심볼-확인) 섹션 참조

**출력 예시:**
```
=== Active Stack Analysis ===
Active Stack: PSP (Process Stack Pointer)
  SP (PSP) = 0x20001000
  Context: Thread mode (Task execution, Post-RTOS)
  Current Task TCB: 0x20001234

--- Stack Boundary Information ---
⚠️  WARNING: Stack boundaries depend on YOUR linker script!
⚠️  TAILORING REQUIRED: Verify stack symbol name in your linker script.

--- Stack Alignment Check ---
Stack Pointer: PROPERLY ALIGNED (8-byte aligned)
  SP = 0x20001000 (aligned)
```

### 4. Phase 2: Pre-RTOS 분석 도구

#### 4.1 Pre-RTOS Fault 분석 (`analyze_fault_pre_rtos`)

FreeRTOS 시작 전 초기화 단계에서 발생한 Fault를 종합적으로 분석합니다.

```bash
(gdb) analyze_fault_pre_rtos
```

**분석 항목:**
1. Pre-RTOS 환경 확인 (FreeRTOS 시작 여부)
2. 기본 Fault 정보 (Fault status registers, MMFAR, BFAR)
3. MSP 스택 분석 (스택 내용, 경계, 사용량)
4. 초기화 함수 컨텍스트 (backtrace)
5. 하드웨어 설정 상태 (CONTROL, PRIMASK, VTOR 등)
6. 메모리 맵 검증 (PC, SP, LR 주소 범위)

**출력 예시:**
```
=== Pre-RTOS Fault Analysis ===

--- Phase Detection ---
Phase: Pre-RTOS (FreeRTOS not started) ✓

--- Fault Information ---
Current IPSR (ISR_NUMBER) = 3
Active Fault: HardFault
CFSR (0xE000ED28) = 0x00008200
HFSR (0xE000ED2C) = 0x40000000
  FORCED = 1 (Forced hard fault)
  BFAR = 0x20001000

--- MSP Stack Analysis ---
MSP (SP) = 0x20001000

--- Stack Content (top 16 words from MSP) ---
Address    Value       (interpreted as address)
0x20001000:  0x08001234  (Flash: 0x08001234)
0x20001004:  0x08001100  (Flash: 0x08001100)
...

--- Initialization Function Context ---
Call stack (backtrace):
#0  HardFault_Handler () at fault.c:50
#1  <signal handler called>
#2  0x08001234 in init_hardware () at init.c:100
#3  0x08001100 in main () at main.c:25

--- Hardware Configuration Status ---
CONTROL = 0x00000000
  SPSEL = 0 (0=MSP, 1=PSP)
  nPRIV = 0 (0=Privileged, 1=Unprivileged)
PRIMASK = 0x00000000 (IRQ disabled: 0)
  ✓ Interrupts enabled
VTOR = 0x08000000 (Vector table base address)
  Vector table at: 0x08000000

--- Memory Map Verification ---
Address Range Validation:
  PC = 0x08001234 ✓ (Flash range)
  MSP = 0x20001000 ✓ (SRAM range)
  LR = 0x08001100 ✓ (Flash range)
```

**⚠️ Tailoring 필요:**
- 스택 경계 심볼 (`_estack`)은 링커 스크립트에 따라 다를 수 있습니다.
- 자세한 Tailoring 가이드: [5.3.1 스택 경계 심볼 확인](#531-스택-경계-심볼-확인) 섹션 참조

**사용 시나리오:**
- 초기화 단계에서 발생한 HardFault 분석
- 메모리 접근 오류 분석
- 스택 오버플로우 감지
- 초기화 순서 문제 분석

#### 4.2 초기화 순서 검증 (`verify_init_sequence`)

초기화 단계의 설정 상태를 검증합니다.

```bash
(gdb) verify_init_sequence
```

**검증 항목:**
1. 클럭 설정 확인 (SysTick clock source)
2. 메모리 맵 설정 확인 (VTOR, address ranges)
3. 인터럽트 벡터 테이블 확인 (Reset handler, HardFault handler)
4. 하드웨어 초기화 상태 확인 (CONTROL, PRIMASK, BASEPRI, FAULTMASK, SysTick)

**출력 예시:**
```
=== Initialization Sequence Verification ===

--- Clock Configuration ---
SysTick CLKSOURCE = 1 (0=External, 1=Processor clock)
  ✓ SysTick using processor clock

--- Memory Map Configuration ---
VTOR = 0x08000000
  ✓ Vector table at Flash address: 0x08000000

--- Interrupt Vector Table ---
Vector table base: 0x08000000
Reset Handler: 0x08001234
  ✓ Reset handler in Flash range
HardFault Handler: 0x08001250
  ✓ HardFault handler in Flash range

--- Hardware Initialization Status ---
CONTROL = 0x00000000
  SPSEL = 0 (0=MSP, 1=PSP)
    ✓ Using MSP (expected for Pre-RTOS)
  nPRIV = 0 (0=Privileged, 1=Unprivileged)
    ✓ Privileged mode (expected for Pre-RTOS)
PRIMASK = 0x00000000 (IRQ disabled: 0)
  ✓ Interrupts enabled
BASEPRI = 0x00000000
  ✓ No base priority masking
FAULTMASK = 0x00000000
  ✓ Faults not masked

SysTick Status:
  ENABLE = 0
  TICKINT = 0
    ✓ SysTick disabled (expected for Pre-RTOS)

=== Verification Summary ===
Vector table: 0x08000000
Stack: MSP = 0x20001000
Execution: PC = 0x08001234
Interrupts: Enabled

Review warnings (⚠) above for potential initialization issues.
```

**⚠️ 주의사항:**
- 클럭 설정 레지스터는 MCU별로 다릅니다. 이 함수는 Cortex-M4 공통 레지스터만 확인합니다.
- MCU별 클럭 레지스터는 데이터시트를 참조하세요.

**사용 시나리오:**
- 초기화 순서 문제 확인
- 하드웨어 설정 상태 검증
- 벡터 테이블 설정 확인

#### 4.3 하드웨어 설정 확인 (`check_hardware_config`)

하드웨어 설정 상태를 상세히 확인합니다.

```bash
(gdb) check_hardware_config
```

**확인 항목:**
1. 클럭 설정 레지스터 (SysTick clock source, calibration)
2. 메모리 보호 설정 (MPU enable status, regions)
3. 인터럽트 우선순위 설정 (System handler priorities, mask registers)

**출력 예시:**
```
=== Hardware Configuration Check ===

--- Clock Configuration ---
SysTick CLKSOURCE = 1
  Clock source: Processor clock
SysTick calibration (TENMS) = 10000
  ✓ 10ms calibration value available

--- Memory Protection (MPU) ---
MPU Type Register (0xE000ED90) = 0x00000800
  MPU Present: Yes
  Number of regions: 8
MPU Control Register (0xE000ED94) = 0x00000000
  ENABLE = 0
    ✓ MPU disabled (expected for Pre-RTOS)
  HFNMIENA = 0 (HardFault/NMI enable)
  PRIVDEFENA = 0 (Privileged default enable)

--- Interrupt Priority Configuration ---
System Handler Priority Registers:
  MemManage Priority = 0x00
  BusFault Priority = 0x00
  UsageFault Priority = 0x00
  PendSV Priority = 0xff
  SysTick Priority = 0xff

Interrupt Mask Registers:
  PRIMASK = 0x00000000 (IRQ disabled: 0)
  BASEPRI = 0x00000000
  FAULTMASK = 0x00000000

=== Configuration Summary ===
MPU: Disabled
Interrupts: Enabled
SysTick: Disabled
```

**⚠️ 주의사항:**
- 클럭 및 MPU 설정은 MCU별로 다릅니다. 이 함수는 Cortex-M4 공통 레지스터만 확인합니다.
- MCU별 레지스터는 데이터시트를 참조하세요.

**사용 시나리오:**
- MPU 설정 확인
- 인터럽트 우선순위 확인
- 클럭 설정 확인

#### 4.4 Pre-RTOS 스택 분석 (`analyze_stack_pre_rtos`)

Pre-RTOS 환경에서 스택을 종합적으로 분석합니다.

```bash
(gdb) analyze_stack_pre_rtos
```

**분석 항목:**
1. MSP 사용 확인 (Pre-RTOS는 MSP만 사용)
2. 스택 경계 확인 (`_estack` 심볼)
3. 스택 오버플로우 감지 (의심스러운 값 패턴 검사)
4. 초기화 함수 호출 스택 (backtrace)

**출력 예시:**
```
=== Pre-RTOS Stack Analysis ===

--- Stack Pointer Selection ---
Active Stack: MSP (Main Stack Pointer) ✓
MSP = 0x20001000

--- Stack Boundary Check ---
⚠️  TAILORING: Verify stack end symbol name in your linker script.
      Common symbols: _estack, __stack_end__, __StackTop, __stack
Checking for stack end symbol...
  Expected symbol: _estack (or equivalent)
  Check your linker script for actual symbol name.
  To check manually: 'print &_estack' or 'info address _estack'

--- Stack Size Estimation ---
Stack grows downward (toward lower addresses).
Current MSP = 0x20001000
Typical stack sizes:
  - Small: 1-2KB (0x400-0x800 bytes)
  - Medium: 4-8KB (0x1000-0x2000 bytes)
  - Large: 16KB+ (0x4000+ bytes)

--- Stack Overflow Detection ---
Stack content analysis (top 32 words from MSP):
✓ No obvious signs of stack corruption in analyzed region.

--- Stack Usage Pattern ---
Uninitialized pattern check (first 16 words):
  Zero values (0x00000000): 2
  All-ones values (0xFFFFFFFF): 0
  ✓ Stack appears to be in use

--- Initialization Function Call Stack ---
Call stack (backtrace):
#0  init_hardware () at init.c:100
#1  main () at main.c:25

--- Stack Frame Information ---
PC = 0x08001234
LR = 0x08001100
SP = 0x20001000 (MSP)

Actual stack content (first 9 words, may contain saved registers):
  SP+0 (0x20001000): 0x08001234 (Flash address - possible return address)
  SP+4 (0x20001004): 0x08001100 (Flash address - possible return address)
  ...

=== Stack Analysis Summary ===
Stack Pointer: MSP = 0x20001000
Suspicious values: 0
Stack usage: In use

Next steps:
  1. Verify stack boundary symbol (_estack) in linker script
  2. Check for stack overflow if suspicious values found
  3. Review call stack (backtrace) for initialization sequence
  4. Verify stack size is sufficient for your application
```

**⚠️ Tailoring 필요:**
- 스택 경계 심볼 (`_estack`)은 링커 스크립트에 따라 다를 수 있습니다.
- 자세한 Tailoring 가이드: [5.3.1 스택 경계 심볼 확인](#531-스택-경계-심볼-확인) 섹션 참조

**사용 시나리오:**
- 스택 오버플로우 감지
- 스택 손상 확인
- 초기화 함수 호출 순서 확인
- 스택 사용량 분석

### 12. Phase 4: 스마트 통합 분석 및 자동화

#### 12.1 스마트 Fault 분석 (`analyze_fault_smart`)

Pre-RTOS/Post-RTOS를 자동 감지하여 적절한 분석을 수행합니다.

```bash
(gdb) analyze_fault_smart
```

**출력 예시:**
```
=== Smart Fault Analysis ===
Detected Phase: Post-RTOS (FreeRTOS running)
Using Post-RTOS analysis...

[Post-RTOS analysis output...]
```

#### 12.2 자동 디버깅 워크플로우 (`auto_debug`)

시스템 상태를 자동으로 수집하고 문제 패턴을 검사합니다.

```bash
(gdb) auto_debug
```

#### 12.3 전문적 Fault 원인 분석 (`diagnose_fault_cause`)

HardFault, MemManage Fault, BusFault, UsageFault의 원인을 전문적으로 분석합니다.

```bash
(gdb) diagnose_fault_cause
```

**출력 예시:**
```
=== Professional Fault Cause Diagnosis ===
Fault Type: HardFault
CFSR = 0x00008200
HFSR = 0x40000000

--- HardFault Analysis ---
FORCED = 1 (Forced hard fault)
Possible causes:
  1. MemManage Fault escalated to HardFault
  2. BusFault escalated to HardFault
  3. UsageFault escalated to HardFault

[Detailed analysis...]
```

### 13. Phase 5: 메모리 및 성능 분석

#### 13.1 FreeRTOS 메모리 분석 (`analyze_memory_freertos`)

FreeRTOS 힙 상태를 분석합니다.

```bash
(gdb) analyze_memory_freertos
```

**출력 예시:**
```
=== FreeRTOS Memory Analysis ===
--- Heap Status ---
Current free heap size: [Use: call xPortGetFreeHeapSize() to get current free heap]
Minimum ever free heap size: [Use: call xPortGetMinimumEverFreeHeapSize() to get minimum]

--- Heap Manager Type ---
Common FreeRTOS heap implementations:
  - heap_1.c: Simple allocation only (no free)
  - heap_2.c: Best fit algorithm (fragmentation possible)
  - heap_3.c: Standard library malloc/free wrapper
  - heap_4.c: First fit algorithm (adjacent block merging)
  - heap_5.c: Multiple memory region support
```

#### 13.2 메모리 누수 감지 (`detect_memory_leak_freertos`)

메모리 할당/해제를 추적하여 누수를 감지합니다.

```bash
(gdb) detect_memory_leak_freertos enable
```

#### 13.3 인터럽트 성능 분석 (`analyze_interrupts_freertos`)

인터럽트 성능을 분석합니다.

```bash
(gdb) analyze_interrupts_freertos
```

#### 13.4 인터럽트 우선순위 검증 (`check_interrupt_priority`)

인터럽트 우선순위 설정을 검증합니다.

```bash
(gdb) check_interrupt_priority
```

**출력 예시:**
```
=== Interrupt Priority Verification ===
--- configMAX_SYSCALL_INTERRUPT_PRIORITY Compliance ---
[WARNING]  Interrupts calling FreeRTOS APIs must have priority >= configMAX_SYSCALL_INTERRUPT_PRIORITY.

To check configMAX_SYSCALL_INTERRUPT_PRIORITY:
  (gdb) print configMAX_SYSCALL_INTERRUPT_PRIORITY
```

### 14. Phase 6: 실시간 모니터링

#### 14.1 FreeRTOS 실시간 모니터링 (`monitor_runtime_freertos`)

FreeRTOS 런타임 상태를 모니터링합니다.

```bash
# 스냅샷 생성
(gdb) monitor_runtime_freertos snapshot

# 연속 모니터링 시작
(gdb) monitor_runtime_freertos start

# 모니터링 상태 확인
(gdb) monitor_runtime_freertos status

# 모니터링 중지
(gdb) monitor_runtime_freertos stop
```

**출력 예시:**
```
=== FreeRTOS Runtime Snapshot ===
--- FreeRTOS Status ---
pxCurrentTCB: 0x20000000 <pxCurrentTCB>

Scheduler State: [Use: call xTaskGetSchedulerState() to get state]
  0 = taskSCHEDULER_NOT_STARTED
  1 = taskSCHEDULER_RUNNING
  2 = taskSCHEDULER_SUSPENDED

--- Current Task ---
[Use: get_current_task to get current task info]

--- Memory Status ---
Free Heap: [Use: call xPortGetFreeHeapSize() to get free heap]
Min Free Heap: [Use: call xPortGetMinimumEverFreeHeapSize() to get minimum]

--- System Tick ---
Tick Count: [Use: print xTickCount to get current tick count]
```

#### 14.2 태스크 성능 모니터링 (`monitor_task_performance`)

태스크 성능을 모니터링합니다.

```bash
# 현재 태스크 모니터링 활성화
(gdb) monitor_task_performance enable

# 특정 태스크 모니터링 활성화
(gdb) monitor_task_performance 0x20001000 enable

# 모니터링 상태 확인
(gdb) monitor_task_performance status
```

#### 14.3 이벤트 로깅 (`log_events`)

디버깅 이벤트를 로깅합니다.

```bash
# Fault 이벤트 로깅 활성화
(gdb) log_events fault enable

# 태스크 전환 이벤트 로깅 활성화
(gdb) log_events task_switch enable

# 메모리 이벤트 로깅 활성화
(gdb) log_events memory enable

# 모든 이벤트 로깅 활성화
(gdb) log_events all enable

# 로깅 상태 확인
(gdb) log_events fault status
```

**출력 예시:**
```
=== Enabling Fault Event Logging ===
Setting breakpoints on fault handlers...

[Manual] Set breakpoints on fault handlers:
  (gdb) break HardFault_Handler
  (gdb) break MemManage_Handler
  (gdb) break BusFault_Handler
  (gdb) break UsageFault_Handler

In breakpoint commands, log fault information:
  commands
    printf "[FAULT] Type: HardFault, PC=0x%08x, LR=0x%08x\n", $pc, $lr
    printf "[FAULT] CFSR=0x%08x, HFSR=0x%08x\n", $r0, $r1
    # Use diagnose_fault_cause for detailed analysis
    continue
  end
```

### 5. Tailoring 가이드

이 GDB 스크립트들은 다양한 타겟 환경에서 사용할 수 있도록 설계되었지만, 일부 설정은 타겟별로 조정이 필요합니다. 아래 가이드를 따라 프로젝트에 맞게 Tailoring하세요.

#### 5.1 Tailoring 항목 개요

다음 항목들이 Tailoring이 필요할 수 있습니다:

**1. FreeRTOS 관련**
- FreeRTOS 심볼 이름 (`pxCurrentTCB` 등)
- TCB 구조체 레이아웃 (FreeRTOS 버전별 오프셋)
- FreeRTOS 설정 (`configUSE_TRACE_FACILITY` 등)

**2. 메모리 맵 관련**
- 스택 경계 심볼 (`_estack` 등)
- 메모리 레이아웃 (Flash, SRAM 주소 범위)

**3. MCU별 설정**
- 클럭 설정 레지스터 (MCU별로 다름)
- MPU 설정 (MCU별로 다름)

**4. 컴파일러/링커 설정**
- 링커 스크립트 심볼 이름
- 메모리 섹션 정의

---

#### 5.2 FreeRTOS 관련 Tailoring

##### 5.2.1 FreeRTOS 심볼 이름 확인

**Tailoring 항목:** `pxCurrentTCB` 심볼 이름

**영향받는 함수:**
- `detect_rtos_phase`
- `detect_context`
- `get_current_task`
- `analyze_fault_pre_rtos`

**찾는 방법:**

**방법 1: GDB에서 심볼 확인**
```bash
# FreeRTOS 심볼 존재 여부 확인
(gdb) check_rtos_symbols

# 특정 심볼 주소 확인
(gdb) info address pxCurrentTCB
# 또는
(gdb) print &pxCurrentTCB
```

**방법 2: 소스 코드에서 확인**
```bash
# FreeRTOS 소스 코드에서 확인
# 파일: FreeRTOS/Source/tasks.c
# 검색: "pxCurrentTCB" 또는 "pxRunningTask"
grep -r "pxCurrentTCB" FreeRTOS/Source/
```

**방법 3: 맵 파일에서 확인**
```bash
# 맵 파일에서 FreeRTOS 심볼 검색
grep "pxCurrentTCB" your_project.map
```

**수정 방법:**
`cm4_freertos.gs` 파일에서 `pxCurrentTCB`를 검색하여 프로젝트의 실제 심볼 이름으로 변경:
```gdb
# 예시: 프로젝트에서 다른 이름을 사용하는 경우
# 원래: set $pxCurrentTCB_addr = &pxCurrentTCB
# 변경: set $pxCurrentTCB_addr = &pxRunningTask  # 또는 실제 심볼 이름
```

##### 5.2.2 TCB 구조체 오프셋 확인

**Tailoring 항목:** TCB 구조체 필드 오프셋 (FreeRTOS 버전별로 다름)

**영향받는 함수:**
- `get_current_task`

**찾는 방법:**

**방법 1: GDB에서 구조체 레이아웃 확인 (권장)**
```bash
# TCB 구조체 레이아웃 확인 (오프셋 포함)
(gdb) ptype /o tskTCB

# 출력 예시:
# type = struct tskTaskControlBlock {
#     /* offset    |  size */  void *pxTopOfStack;
#     /*    4     |    16 */  ListItem_t xStateListItem;
#     /*   20     |    16 */  ListItem_t xEventListItem;
#     /*   36     |     4 */  UBaseType_t uxPriority;
#     /*   40     |     4 */  StackType_t *pxStack;
#     /*   44     |     4 */  char *pcTaskName;
# }
```

**방법 2: FreeRTOS 소스 코드에서 확인**
```bash
# FreeRTOS 소스 코드에서 TCB 구조체 정의 확인
# 파일: FreeRTOS/Source/tasks.c 또는 FreeRTOS/Source/include/task.h
# 검색: "typedef struct tskTaskControlBlock" 또는 "tskTCB"
grep -A 50 "typedef struct tskTaskControlBlock" FreeRTOS/Source/include/task.h
```

**방법 3: 헤더 파일에서 직접 확인**
```c
// FreeRTOS/Source/include/task.h
typedef struct tskTaskControlBlock {
    volatile StackType_t *pxTopOfStack;  // offset 0
    ListItem_t xStateListItem;           // offset 4
    ListItem_t xEventListItem;           // offset 20
    UBaseType_t uxPriority;              // offset 36 (v10.x)
    // ...
} tskTCB;
```

**FreeRTOS 버전별 일반적인 오프셋:**

**FreeRTOS v10.x:**
- `pxTopOfStack`: offset 0
- `xStateListItem`: offset 4
- `xEventListItem`: offset 20
- `uxPriority`: offset 36
- `pxStack`: offset 40
- `pcTaskName`: offset 44 (if `configUSE_TRACE_FACILITY` enabled)

**FreeRTOS v9.x:**
- `pxTopOfStack`: offset 0
- `xStateListItem`: offset 4
- `xEventListItem`: offset 20
- `uxPriority`: offset 20
- `pxStack`: offset 24
- `pcTaskName`: offset 28 (if `configUSE_TRACE_FACILITY` enabled)

**수정 방법:**
`cm4_freertos.gs`의 `get_current_task` 함수에서 오프셋 값 수정:
```gdb
# 예시: FreeRTOS v9.x를 사용하는 경우
# 원래: set $uxPriority = *(UBaseType_t*)($pxCurrentTCB_value + 36)
# 변경: set $uxPriority = *(UBaseType_t*)($pxCurrentTCB_value + 20)
```

##### 5.2.3 FreeRTOS 설정 확인

**Tailoring 항목:** `configUSE_TRACE_FACILITY` 설정

**영향받는 함수:**
- `get_current_task` (태스크 이름 표시)

**찾는 방법:**

**방법 1: FreeRTOS 설정 파일에서 확인**
```c
// FreeRTOSConfig.h 또는 프로젝트 설정 파일
#define configUSE_TRACE_FACILITY    1  // 1이면 태스크 이름 사용 가능
```

**방법 2: 컴파일러 정의 확인**
```bash
# 컴파일러 명령어에서 확인
grep "configUSE_TRACE_FACILITY" your_build_script.sh
# 또는
grep "configUSE_TRACE_FACILITY" Makefile
```

**방법 3: GDB에서 확인**
```bash
# 설정 값 확인 (심볼이 있는 경우)
(gdb) print configUSE_TRACE_FACILITY
```

**참고:** `configUSE_TRACE_FACILITY`가 0이면 `pcTaskName` 필드가 없을 수 있습니다.

---

#### 5.3 메모리 맵 관련 Tailoring

##### 5.3.1 스택 경계 심볼 확인

**Tailoring 항목:** 스택 끝 주소 심볼 이름 (`_estack` 등)

**영향받는 함수:**
- `get_active_stack`
- `analyze_fault_pre_rtos`
- `analyze_stack_pre_rtos`

**찾는 방법:**

**방법 1: 링커 스크립트에서 확인 (권장)**
```bash
# 링커 스크립트 파일 찾기 (.ld, .lds, .linker 등)
find . -name "*.ld" -o -name "*.lds" -o -name "*linker*"

# 링커 스크립트에서 스택 관련 심볼 검색
grep -i "stack\|_estack\|__stack" your_linker_script.ld
```

**링커 스크립트 예시:**
```ld
/* 링커 스크립트에서 스택 심볼 정의 확인 */
MEMORY
{
    RAM (xrw) : ORIGIN = 0x20000000, LENGTH = 64K
}

_estack = ORIGIN(RAM) + LENGTH(RAM);  /* 스택 끝 주소 */
/* 또는 */
__stack_end__ = ORIGIN(RAM) + LENGTH(RAM);
/* 또는 */
__StackTop = ORIGIN(RAM) + LENGTH(RAM);
```

**방법 2: GDB에서 심볼 확인**
```bash
# 다양한 스택 심볼 이름 시도
(gdb) info address _estack
(gdb) info address __stack_end__
(gdb) info address __StackTop
(gdb) info address __stack
(gdb) info address __stack_limit

# 심볼이 존재하면 주소가 표시됨
```

**방법 3: 맵 파일에서 확인**
```bash
# 맵 파일에서 스택 관련 심볼 검색
grep -i "stack\|estack" your_project.map
```

**일반적인 심볼 이름:**
- `_estack` (STM32 등)
- `__stack_end__` (일부 툴체인)
- `__StackTop` (ARM 표준)
- `__stack` (일부 시스템)
- `__stack_limit` (일부 시스템)

**수정 방법:**
`cm4_freertos.gs` 파일에서 `_estack`를 검색하여 프로젝트의 실제 심볼 이름으로 변경:
```gdb
# 예시: __StackTop를 사용하는 경우
# 원래: printf "  Expected symbol: _estack (or equivalent)\n"
# 변경: printf "  Expected symbol: __StackTop (or equivalent)\n"
# 
# 실제 사용 시:
# 원래: set $estack_addr = &_estack
# 변경: set $estack_addr = &__StackTop
```

##### 5.3.2 메모리 레이아웃 확인

**Tailoring 항목:** Flash, SRAM 주소 범위

**영향받는 함수:**
- `analyze_fault_pre_rtos` (메모리 맵 검증)
- `verify_init_sequence` (주소 범위 검증)

**찾는 방법:**

**방법 1: 링커 스크립트에서 확인**
```ld
/* 링커 스크립트에서 메모리 레이아웃 확인 */
MEMORY
{
    FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 512K
    RAM (xrw)  : ORIGIN = 0x20000000, LENGTH = 128K
}
```

**방법 2: MCU 데이터시트 확인**
- MCU 데이터시트의 "Memory Map" 섹션 참조
- 일반적인 Cortex-M4 메모리 맵:
  - Flash: 0x08000000 - 0x081FFFFF (2MB typical)
  - SRAM: 0x20000000 - 0x2000FFFF (64KB typical)

**방법 3: GDB에서 확인**
```bash
# 메모리 섹션 정보 확인
(gdb) info files
(gdb) maint info sections
```

**수정 방법:**
`cm4_freertos.gs`의 `analyze_fault_pre_rtos` 함수에서 주소 범위 수정:
```gdb
# 예시: 다른 메모리 레이아웃을 사용하는 경우
# 원래: if $pc >= 0x08000000 && $pc < 0x08200000
# 변경: if $pc >= 0x00000000 && $pc < 0x00100000  # 실제 Flash 범위
```

---

#### 5.4 MCU별 설정 Tailoring

##### 5.4.1 클럭 설정 레지스터

**Tailoring 항목:** MCU별 클럭 설정 레지스터

**영향받는 함수:**
- `verify_init_sequence` (SysTick 클럭 소스만 확인)
- `check_hardware_config` (SysTick 클럭 소스만 확인)

**찾는 방법:**

**방법 1: MCU 데이터시트 확인**
- MCU 데이터시트의 "Clock Configuration" 또는 "RCC (Reset and Clock Control)" 섹션 참조
- 일반적인 레지스터:
  - STM32: RCC_CR, RCC_CFGR 등
  - NXP: CCM_CCGR 등
  - TI: SYSCTL 등

**방법 2: MCU 헤더 파일에서 확인**
```c
// 예시: STM32
// 파일: stm32f4xx.h 또는 MCU별 헤더 파일
#define RCC_BASE           0x40023800
#define RCC_CR             (RCC_BASE + 0x00)
#define RCC_CFGR           (RCC_BASE + 0x08)
```

**방법 3: 소스 코드에서 확인**
```bash
# 프로젝트에서 클럭 설정 함수 찾기
grep -r "SystemInit\|clock_init\|RCC_" your_project/
```

**참고:** 현재 GDB 스크립트는 Cortex-M4 공통 레지스터(SysTick)만 확인합니다. MCU별 클럭 레지스터를 확인하려면 함수를 확장해야 합니다.

##### 5.4.2 MPU 설정

**Tailoring 항목:** MPU 레지스터 주소 (일부 MCU는 MPU가 없을 수 있음)

**영향받는 함수:**
- `check_hardware_config`

**찾는 방법:**

**방법 1: MCU 데이터시트 확인**
- MCU 데이터시트의 "Memory Protection Unit (MPU)" 섹션 참조
- Cortex-M4 표준 MPU 레지스터:
  - MPU_TYPE: 0xE000ED90
  - MPU_CTRL: 0xE000ED94

**방법 2: GDB에서 확인**
```bash
# MPU 존재 여부 확인
(gdb) x/1xw 0xE000ED90
# 값이 0이면 MPU가 없을 수 있음
```

**참고:** 현재 GDB 스크립트는 Cortex-M4 표준 MPU 레지스터를 사용합니다. 대부분의 Cortex-M4 MCU에서 동일합니다.

---

#### 5.5 컴파일러/링커 설정 Tailoring

##### 5.5.1 링커 스크립트 위치 확인

**찾는 방법:**

**방법 1: 빌드 시스템에서 확인**
```bash
# Makefile에서 확인
grep "\.ld\|linker" Makefile

# CMake에서 확인
grep "LINKER_SCRIPT\|\.ld" CMakeLists.txt

# 프로젝트 설정 파일에서 확인
grep "linker\|\.ld" your_project_config.json
```

**방법 2: 빌드 출력에서 확인**
```bash
# 빌드 로그에서 링커 스크립트 확인
make 2>&1 | grep "\.ld"
# 또는
arm-none-eabi-gcc ... -T your_linker_script.ld ...
```

**방법 3: 프로젝트 구조에서 찾기**
```bash
# 일반적인 위치
find . -name "*.ld" -o -name "*.lds" -o -name "*linker*"
# 일반적인 위치:
# - project_root/linker_script.ld
# - project_root/STM32F4xx_LinkerScript.ld
# - project_root/ldscripts/
```

##### 5.5.2 컴파일러 정의 확인

**찾는 방법:**

**방법 1: 빌드 스크립트에서 확인**
```bash
# Makefile에서 컴파일러 정의 확인
grep "DEFINE\|-D" Makefile

# 예시:
# CFLAGS += -DCONFIG_USE_TRACE_FACILITY=1
```

**방법 2: 헤더 파일에서 확인**
```c
// 프로젝트 설정 헤더 파일
#define CONFIG_USE_TRACE_FACILITY    1
```

**방법 3: GDB에서 확인**
```bash
# 컴파일러 정의 확인 (심볼이 있는 경우)
(gdb) info macros CONFIG_USE_TRACE_FACILITY
```

---

#### 5.6 설정 파일 (`cm4_config.gs`)

모든 Tailoring 항목은 `cm4_config.gs` 파일에서 중앙 관리됩니다. 이 파일을 수정하여 타겟별 설정을 변경할 수 있습니다.

**현재 설정된 값 확인:**
```gdb
(gdb) show_config
```

**설정 검증:**
```gdb
(gdb) verify_config
```

**수동 설정 (필요 시):**
```gdb
# FreeRTOS 심볼 주소 수동 설정
(gdb) set $CONFIG_PXCURRENTTCB_ADDR = &pxRunningTask
(gdb) set $CONFIG_ESTACK_ADDR = &__StackTop

# 메모리 범위 수정
(gdb) set $CONFIG_FLASH_START = 0x08000000
(gdb) set $CONFIG_FLASH_END = 0x08100000
(gdb) set $CONFIG_SRAM_START = 0x20000000
(gdb) set $CONFIG_SRAM_END = 0x20020000
```

**자동 감지 기능:**
- `pxCurrentTCB`와 `_estack` 심볼은 자동으로 감지되어 설정 변수에 저장됩니다.
- 첫 실행 시 기본값(`pxCurrentTCB`, `_estack`)을 사용하고, 이후 설정 변수에 저장된 값을 사용합니다.

**설정 파일 구조:**
```gdb
# FreeRTOS 심볼
CONFIG_PXCURRENTTCB_ADDR = &pxCurrentTCB (자동 감지)
CONFIG_ESTACK_ADDR = &_estack (자동 감지)

# 메모리 레이아웃
CONFIG_FLASH_START = 0x20000000
CONFIG_FLASH_END = 0x20100000
CONFIG_SRAM_START = 0x200D0000
CONFIG_SRAM_END = 0x20100000
CONFIG_PERIPHERAL_START = 0x40000000
CONFIG_PERIPHERAL_END = 0x60000000

# TCB 오프셋
CONFIG_TCB_OFFSET_PXTOP_OF_STACK = 0
CONFIG_TCB_OFFSET_UXPRIORITY = 108
CONFIG_TCB_OFFSET_PCTASKNAME = 116
CONFIG_TCB_OFFSET_PXSTACK = 112
CONFIG_TCB_OFFSET_PXENDOFSTACK = 132
CONFIG_TCB_OFFSET_XSTATELISTITEM = 76
CONFIG_TCB_OFFSET_XEVENTLISTITEM = 92
```

**⚠️ 주의사항:**
- 메모리 주소 범위는 실제 타겟 MCU의 메모리 맵과 일치해야 합니다.
- TCB 오프셋은 실제 FreeRTOS 버전과 일치해야 합니다.
- 설정 변경 후 `verify_config`로 검증하세요.

**✅ Tailoring 완료 상태:**
- ✅ 모든 `pxCurrentTCB` 참조가 설정 변수 사용
- ✅ 모든 `_estack` 참조가 설정 변수 사용
- ✅ 모든 메모리 주소 범위가 설정 변수 사용
- ✅ 모든 TCB 오프셋이 설정 변수 사용
- ✅ 하드코딩된 값 없음

---

#### 5.7 Tailoring 체크리스트

프로젝트에 GDB 스크립트를 적용하기 전에 다음 항목을 확인하세요:

**FreeRTOS 관련:**
- [ ] `pxCurrentTCB` 심볼이 존재하는지 확인 (`check_rtos_symbols` 사용)
- [ ] TCB 구조체 오프셋 확인 (`ptype /o tskTCB` 사용)
- [ ] FreeRTOS 버전 확인 (v9.x vs v10.x)
- [ ] `configUSE_TRACE_FACILITY` 설정 확인

**메모리 맵 관련:**
- [ ] 스택 경계 심볼 이름 확인 (링커 스크립트 또는 `info address` 사용)
- [ ] Flash 주소 범위 확인 (링커 스크립트 또는 데이터시트)
- [ ] SRAM 주소 범위 확인 (링커 스크립트 또는 데이터시트)

**MCU별 설정:**
- [ ] MPU 존재 여부 확인 (`x/1xw 0xE000ED90` 사용)
- [ ] 클럭 설정 레지스터 확인 (MCU 데이터시트 참조, 필요시)

**검증:**
- [ ] `check_rtos_symbols` 실행하여 FreeRTOS 심볼 확인
- [ ] `detect_rtos_phase` 실행하여 Pre/Post-RTOS 감지 확인
- [ ] `get_current_task` 실행하여 TCB 정보 확인 (오프셋이 올바른지 확인)
- [ ] `get_active_stack` 실행하여 스택 심볼 확인

---

#### 5.8 Tailoring 수정 예시

**예시 1: FreeRTOS v9.x 사용 시 TCB 오프셋 수정**

```gdb
# cm4_freertos.gs의 get_current_task 함수에서
# 원래 (v10.x):
set $uxPriority = *(UBaseType_t*)($pxCurrentTCB_value + 36)

# 수정 (v9.x):
set $uxPriority = *(UBaseType_t*)($pxCurrentTCB_value + 20)
```

**예시 2: 다른 스택 심볼 이름 사용 시**

```gdb
# cm4_freertos.gs의 get_active_stack 함수에서
# 원래:
printf "  Expected symbol: _estack (or equivalent)\n"

# 수정 (__StackTop 사용):
printf "  Expected symbol: __StackTop (or equivalent)\n"
# 그리고 실제 사용 시:
set $estack_addr = &__StackTop
```

**예시 3: 다른 메모리 레이아웃 사용 시**

```gdb
# cm4_freertos.gs의 analyze_fault_pre_rtos 함수에서
# 원래:
if $pc >= 0x08000000 && $pc < 0x08200000

# 수정 (다른 Flash 범위):
if $pc >= 0x00000000 && $pc < 0x00100000
```

### 6. 사용 시나리오

#### 시나리오 1: FreeRTOS 시작 여부 확인

```bash
(gdb) detect_rtos_phase
# $rtos_started 변수로 결과 확인
(gdb) if $rtos_started == 1
  > printf "FreeRTOS is running\n"
  > get_current_task
  > end
```

#### 시나리오 2: Fault 발생 시 컨텍스트 확인

```bash
# HardFault 발생 후
(gdb) detect_context
# 현재 컨텍스트 확인 (Task vs Interrupt)
(gdb) get_active_stack
# 스택 상태 확인
```

#### 시나리오 3: 스택 오버플로우 확인

```bash
(gdb) get_active_stack
# 스택 정렬 확인
# 스택 경계 확인 (링커 스크립트 심볼 필요)
```

## 고급 디버깅 기능 가이드 (cm4_debug.gs)

`cm4_debug.gs` 스크립트는 고급 디버깅 기능을 제공합니다. 각 기능의 사용법과 예제를 아래에 설명합니다.

### 1. 디버깅 세션 초기화

디버깅 세션 시작 시 기본 설정을 자동으로 적용합니다.

**기능:**
- 출력 형식 설정 (pretty print, array 출력, array-indexes 등)
- 임베디드 디버깅 환경 설정 (pagination off, confirm off, remotetimeout 등)
- 시스템 정보 및 초기 레지스터 상태 표시

**주요 설정:**
- `set print pretty on`: 구조체/배열을 보기 좋게 출력
- `set print array on`: 배열 전체 출력
- `set print array-indexes on`: 배열 인덱스 표시
- `set print elements 0`: 출력 제한 없음
- `set print null-stop on`: NULL 문자에서 중단
- `set pagination off`: 긴 출력 자동 스크롤 (임베디드 환경 편의)
- `set confirm off`: 확인 프롬프트 비활성화 (자동화 편의)
- `set remotetimeout 5`: 원격 타겟 통신 타임아웃 5초
- `set mem inaccessible-by-default off`: 접근 불가 메모리 접근 시도 허용 (임베디드 환경 편의)

#### VS Code launch.json에서 자동 실행

VS Code의 `launch.json`에서 `gdbCommands`에 `init_debug`를 추가하면 디버깅 세션이 시작될 때마다 자동으로 실행됩니다:

```json
"gdbCommands": [
    "target remote localhost:3333",
    "source ${workspaceFolder}/cm4_utils.gs",
    "source ${workspaceFolder}/cm4_watchpoints.gs",
    "source ${workspaceFolder}/cm4_debug.gs",
    "source ${workspaceFolder}/cm4_freertos.gs",
    "source ${workspaceFolder}/cm4_smart.gs",
    "source ${workspaceFolder}/cm4_performance.gs",
    "init_debug",
    "monitor reset halt",
    "load",
    "monitor reset halt"
]
```

**중요:** `init_debug`는 반드시 스크립트 로드(`source`) 명령어 **이후**에 배치해야 합니다. 또한 타겟 연결(`target remote`) 후에 실행하는 것이 안전합니다.

#### 대화형 세션에서 수동 실행

GDB 대화형 세션에서 수동으로 실행할 수도 있습니다:

```bash
(gdb) init_debug
```

**출력 예시:**
```
=== Initializing Cortex-M4 Debug Session ===
Print formatting: enabled (pretty, array, array-indexes)
Embedded debug settings: enabled (pagination off, confirm off)
Remote timeout: 5 seconds

=== System Information ===
[프로그램 정보]

=== Initial Registers ===
[레지스터 정보]

=== Debug Session Initialized ===
Available custom commands: show_regs, dump_mem, watch_var, trace_enter, etc.
Use 'help [command]' for command documentation.
```

### 2. 함수 호출 추적

#### 2.1 함수 진입 추적 (`trace_enter`)

함수가 호출될 때마다 자동으로 정보를 출력하고 시스템을 hold합니다.

```bash
(gdb) trace_enter my_function
(gdb) trace_enter process_data
```

**출력 예시:**
```
[ENTER] Function entry at PC=0x08001234
SP=0x20001000 LR=0x08001200 PC=0x08001234
Arguments (R0-R3): R0=0x00000042 R1=0x00000001 R2=0x20002000 R3=0x00000000
Preserved (R4-R11): R4=0x00000000 R5=0x00000000 R6=0x00000000 R7=0x00000000
R8=0x00000000 R9=0x00000000 R10=0x00000000 R11=0x00000000

#0  my_function (arg1=66, arg2=1) at main.c:10
#1  0x08001200 in caller_function () at main.c:25
#2  0x08001100 in main () at main.c:50
```

**주요 특징:**
- Persistent breakpoint(`break`)를 사용하여 모든 함수 호출에서 동작
- 함수 진입 시점에 상세한 레지스터 상태 자동 출력
  - 함수 인자 레지스터 (R0-R3, ARM calling convention)
  - 보존 레지스터 (R4-R11)
  - 주요 레지스터 (SP, LR, PC)
- 호출 경로 추적 (backtrace)
- 수동으로 `continue` 실행 필요 (안정성을 위해 자동 continue 제거)

**주의사항:**
- 함수 진입 직후에는 함수 인자 정보가 사용 불가능할 수 있어 제거되었습니다.
- 인자 정보가 필요한 경우 함수 내부에서 별도 breakpoint를 설정하세요.
- `continue`를 수동으로 실행해야 합니다 (GDB 서버 안정성을 위해 자동 continue 제거).
- Backtrace는 스택이 손상된 경우 실패할 수 있지만 실행은 계속됩니다.

**사용 시나리오:**
- 함수 호출 빈도 확인
- 함수 호출 시점의 레지스터 상태 확인 (인자, 보존 레지스터)
- 호출 경로 추적 (backtrace)
- 함수 인자 전달 문제 분석
- 레지스터 손상 추적

#### 2.2 함수 반환값 추적 (`trace_return`)

함수 리턴 지점에서 반환값을 확인할 수 있도록 breakpoint를 설정합니다.

```bash
(gdb) trace_return calculate_sum
(gdb) trace_return get_status
```

**사용 방법:**
1. `trace_return`으로 함수에 breakpoint 설정
2. Breakpoint가 hit되면 `finish` 명령어로 함수 종료까지 실행
3. `print $r0`로 리턴 값 확인
4. `continue`로 실행 계속

**출력 예시:**
```
Setting trace breakpoint for function return: calculate_sum
Trace breakpoint set at function entry.
Usage: When breakpoint hits, use 'finish' to execute until function return.
       Then check return value with 'print $r0'.
       Finally use 'continue' to resume execution.

# Breakpoint hit 시:
[RETURN] Function entry detected at PC=0x08001234
  Note: Use 'finish' command to execute until function return
  Note: Return value will be in R0 after 'finish'
  SP=0x20001000, LR=0x08001200

(gdb) finish
Run till exit from #0  calculate_sum () at main.c:10
(gdb) print $r0
$1 = 0x00000042
(gdb) continue
```

**주요 특징:**
- Persistent breakpoint(`break`)를 사용하여 모든 함수 호출에서 동작
- 함수 진입 시점에 breakpoint 설정
- 수동으로 `finish` 실행하여 함수 리턴 지점까지 실행
- 리턴 값은 R0 레지스터에 저장됨 (ARM calling convention)

**주의사항:**
- `finish`와 `continue`를 수동으로 실행해야 합니다 (GDB 서버 안정성을 위해 자동 실행 제거).
- Breakpoint는 함수 진입 시점에 설정되므로, 리턴 지점까지 실행하려면 `finish` 명령어가 필요합니다.

**사용 시나리오:**
- 함수 반환값 검증
- 반환값 패턴 분석
- 리턴 값 오류 분석

### 3. 메모리 보호 및 감지

#### 3.1 메모리 영역 보호 (`protect_memory`)

특정 메모리 영역이 수정되면 자동으로 중단됩니다.

```bash
(gdb) protect_memory 0x20000000 0x20001000
(gdb) protect_memory 0x20000000 0x20000FFF
```

**출력 예시 (메모리 보호 위반 시):**
```
!!! MEMORY PROTECTION VIOLATION !!!
Protected region start (0x20000000) was modified!
[레지스터 정보]
[스택 트레이스]
```

**주요 특징:**
- 메모리 영역의 시작과 끝 주소에 watchpoint 설정
- 위반 시 자동 중단 (기본 동작)
- 레지스터 상태 및 스택 트레이스 자동 출력

**주의사항:**
- 기본적으로 메모리 보호 위반 시 프로그램이 멈춥니다 (분석 가능).
- 자동으로 계속 실행하려면 `protect_memory` 함수 내의 `continue` 주석을 해제하세요.
- Cortex-M4는 최대 4개의 하드웨어 watchpoint를 지원합니다.
- 여러 메모리 영역을 보호하려면 하드웨어 watchpoint 제한을 고려하세요.

### 4. 무한 루프 감지 (`detect_loop`)

특정 위치가 과도하게 반복되면 무한 루프로 판단하고 경고합니다.

```bash
(gdb) detect_loop main_loop
(gdb) detect_loop polling_loop
```

**동작:**
- 지정된 위치가 1000번 이상 반복되면 경고 출력
- 레지스터 상태 및 스택 트레이스 표시
- 무한 루프 방지를 위해 breakpoint 자동 비활성화
- 중단 후 수동으로 확인 가능

**출력 예시:**
```
Loop detection enabled for: main_loop (max 1000 iterations)
...
!!! POSSIBLE INFINITE LOOP DETECTED !!!
Location: main_loop
Loop count: 1001
[레지스터 정보]
[스택 트레이스]
```

**주요 특징:**
- 변수 초기화를 breakpoint 설정 전에 수행하여 정확한 카운팅
- 루프 감지 시 breakpoint 자동 비활성화로 무한 루프 방지
- 1000번 반복 후 자동 중단

**사용 시나리오:**
- 무한 루프 버그 디버깅
- 타임아웃 감지
- 루프 성능 분석

### 5. 변수 변경 히스토리 추적 (`watch_history`)

변수가 변경될 때마다 히스토리를 기록하고 자동으로 계속 실행합니다.

```bash
(gdb) watch_history g_counter
(gdb) watch_history state_machine
```

**출력 예시:**
```
[HISTORY] g_counter changed at PC=0x08001500
  Value: 42
  From: #0  increment_counter () at main.c:123
```

**사용 시나리오:**
- 변수 변경 패턴 분석
- 상태 머신 디버깅
- 전역 변수 변경 추적

**주의사항:**
- 자동으로 계속 실행되므로 프로그램 실행 속도가 느려질 수 있습니다.
- 변수 변경 빈도가 높은 경우 주의하세요.

### 6. 인터럽트 핸들러 추적 (`measure_handler`)

인터럽트 핸들러의 진입 및 종료를 추적합니다.

```bash
(gdb) measure_handler SysTick_Handler
(gdb) measure_handler UART_IRQHandler
```

**출력 예시:**
```
[HANDLER] SysTick_Handler started at PC=0x08001000
[HANDLER] SysTick_Handler finished
```

**주요 특징:**
- Temporary breakpoint(`tbreak`)를 사용하여 한 번만 실행 (무한 루프 방지)
- 인터럽트가 자주 발생하는 경우에도 안정적으로 동작
- 함수 종료 시점에 `finish` 명령어 사용

**사용 시나리오:**
- 인터럽트 핸들러 호출 빈도 확인
- 인터럽트 핸들러 실행 추적
- 인터럽트 관련 문제 디버깅

**주의사항:**
- 실제 실행 시간 측정은 하드웨어 타이머가 필요합니다.
- 이 기능은 진입/종료만 추적합니다.
- `finish` 명령어를 breakpoint commands 안에서 사용하므로, 일부 환경에서는 불안정할 수 있습니다.

### 7. 레지스터 변경 추적 (`trace_register`)

레지스터 변경을 추적하는 실용적인 방법을 제공합니다.

**사용법:**

```bash
# 함수 범위에서 레지스터 추적
(gdb) trace_register r0 my_function

# 주소 범위에서 레지스터 추적
(gdb) trace_register r0 0x08000000 0x08001000

# 사용 가이드 표시
(gdb) trace_register r0
```

**출력 예시 (함수 범위 추적):**
```
Tracing register r0 in function: my_function
Register entry value logged.
To track exit value, use: trace_return my_function
Or manually check: 'finish' then 'print $r0'
[TRACE] my_function entered: r0 = 0x12345678 (PC=0x08001234)
```

**출력 예시 (주소 범위 추적):**
```
Tracing register r0 in address range: 0x08000000 - 0x08001000
[TRACE] Range start: r0 = 0x12345678
[TRACE] r0 changed in range: 0x12345678 -> 0x87654321
```

**주요 특징:**
- 함수 진입 시점에 레지스터 값 저장 및 출력
- 주소 범위의 시작과 끝에서 레지스터 값 비교
- 사용 가이드 제공 (조건부 breakpoint, step 모드 등)

**사용 시나리오:**
- 함수 내에서 특정 레지스터 변경 추적
- 특정 코드 영역에서 레지스터 변경 확인
- 레지스터 추적 방법 안내

**참고:**
- GDB는 레지스터 변경을 직접 watch할 수 없습니다.
- 이 함수는 breakpoint 기반의 실용적인 대안을 제공합니다.
- 함수 종료 추적은 `trace_return` 함수를 함께 사용하거나 수동 확인이 필요합니다.

### 8. 메모리 패턴 검증 (`verify_pattern`)

메모리 영역이 특정 패턴으로 채워져 있는지 검증합니다.

```bash
(gdb) verify_pattern 0x20000000 1024 0xDEADBEEF
(gdb) verify_pattern 0x20000000 512 0x00000000
```

**출력 예시 (성공):**
```
Verifying memory pattern...
  Address: 0x20000000
  Size: 1024 bytes (256 words)
  Expected pattern: 0xDEADBEEF
  Verification PASSED (256 words checked)
```

**출력 예시 (실패):**
```
Verifying memory pattern...
  Address: 0x20000000
  Size: 1024 bytes (256 words)
  Expected pattern: 0xDEADBEEF
  ERROR at 0x20000010: expected 0xDEADBEEF, got 0x12345678
  Verification FAILED: 1 errors out of 256 words checked
```

**주요 특징:**
- 입력 검증: size가 0보다 크고 1MB 이하인지 확인
- 무한 루프 방지: 최대 반복 횟수 제한으로 안전한 실행
- 오류 제한: 100개 이상 오류 발생 시 자동 중단
- 진행 상황 추적: 검증된 단어 수와 반복 횟수 표시

**사용 시나리오:**
- 메모리 초기화 검증
- 메모리 손상 감지
- 특정 패턴으로 채워진 메모리 확인

**주의사항:**
- 검증은 4바이트 단위(word)로 수행됩니다.
- 접근 불가능한 메모리 영역은 오류를 발생시킬 수 있습니다.
- 큰 메모리 영역 검증 시 시간이 오래 걸릴 수 있습니다 (최대 1MB 제한).

### 9. 빠른 상태 확인 (`quick_status`)

현재 디버깅 상태를 빠르게 확인합니다.

```bash
(gdb) quick_status
```

**출력 예시:**
```
=== Quick Status ===
PC = 0x08001234  SP = 0x20001000  LR = 0x08001245
Program status: [프로그램 실행 상태]
Current function: [함수 정보]
Active breakpoints: [breakpoint 정보]
```

**주요 특징:**
- 레지스터 정보 (PC, SP, LR)
- 프로그램 실행 상태 확인
- 현재 프레임 정보 (스택이 손상된 경우 실패 가능)
- 활성 breakpoint 목록

**사용 시나리오:**
- 디버깅 중 빠른 상태 확인
- breakpoint 설정 확인
- 현재 실행 위치 파악
- 프로그램 실행 상태 확인

**주의사항:**
- `info frame`은 스택이 손상된 경우 실패할 수 있지만, 함수는 계속 진행됩니다.

### 실제 사용 예제

#### 예제 1: 함수 호출 추적 및 변수 변경 히스토리

```bash
# 함수 진입 추적 설정
(gdb) trace_enter process_data
(gdb) trace_enter update_counter

# 변수 변경 추적 설정
(gdb) watch_history g_data_counter

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- `process_data`와 `update_counter` 함수가 호출될 때마다 정보가 출력됩니다.
- `g_data_counter` 변수가 변경될 때마다 히스토리가 기록됩니다.
- 프로그램은 자동으로 계속 실행됩니다.

#### 예제 2: 메모리 보호 및 무한 루프 감지

```bash
# 메모리 영역 보호 (버퍼 영역)
(gdb) protect_memory 0x20000000 0x20001000

# 무한 루프 감지 설정
(gdb) detect_loop main_loop

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- 0x20000000부터 0x20001000까지의 메모리가 수정되면 자동으로 중단됩니다.
- `main_loop`가 1000번 이상 반복되면 경고를 출력합니다.

#### 예제 3: 인터럽트 핸들러 추적 및 메모리 패턴 검증

```bash
# 인터럽트 핸들러 추적
(gdb) measure_handler SysTick_Handler
(gdb) measure_handler EXTI0_IRQHandler

# 메모리 패턴 검증 (초기화 확인)
(gdb) verify_pattern 0x20000000 1024 0x00000000

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- SysTick_Handler와 EXTI0_IRQHandler가 호출될 때마다 정보가 출력됩니다.
- 메모리 영역이 0으로 초기화되어 있는지 확인합니다.

#### 예제 4: 통합 디버깅 시나리오

```bash
# 디버깅 세션 초기화
(gdb) init_debug

# 빠른 상태 확인
(gdb) quick_status

# 함수 진입 추적
(gdb) trace_enter critical_function

# 메모리 보호
(gdb) protect_memory 0x20000000 0x20001000

# 무한 루프 감지
(gdb) detect_loop processing_loop

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면 종합적인 디버깅 환경이 구성됩니다.

## Watchpoint 관리 가이드 (cm4_watchpoints.gs)

`cm4_watchpoints.gs` 스크립트는 watchpoint를 효과적으로 관리하는 기능을 제공합니다. 각 기능의 사용법과 예제를 아래에 설명합니다.

### 1. 기본 Watchpoint 설정

#### 1.1 변수 Watchpoint (`watch_var`)

변수가 수정될 때 프로그램을 중단합니다.

```bash
(gdb) watch_var my_counter
(gdb) watch_var global_state
```

**출력 예시:**
```
Setting watchpoint on variable: my_counter
Note: Cortex-M4 typically supports 4 hardware watchpoints.
```

**주의사항:**
- Cortex-M4는 일반적으로 4개의 하드웨어 watchpoint만 지원합니다.
- `info watchpoints`로 현재 watchpoint 개수를 확인하세요.

#### 1.2 메모리 주소 Watchpoint (`watch_addr`)

특정 메모리 주소에 watchpoint를 설정합니다.

```bash
(gdb) watch_addr 0x20000000
(gdb) watch_addr 0x20001000
```

**출력 예시:**
```
Setting watchpoint on address: 0x20000000
Note: Cortex-M4 typically supports 4 hardware watchpoints.
```

**주요 특징:**
- 주소 범위 검증 포함 (0x00000001 ~ 0xFFFFFFFE)
- 잘못된 주소 입력 시 오류 메시지 표시

#### 1.3 Read/Access Watchpoint

읽기 또는 접근(write/read) watchpoint를 설정합니다.

```bash
# Read watchpoint (읽기 시 중단)
(gdb) rwatch_var global_data

# Access watchpoint (읽기 또는 쓰기 시 중단)
(gdb) awatch_var shared_buffer
```

### 2. 조건부 Watchpoint

#### 2.1 조건부 Watchpoint (`watch_if`)

특정 조건이 만족될 때만 중단합니다.

```bash
(gdb) watch_if counter counter > 100
(gdb) watch_if state state == 5
```

#### 2.2 범위 기반 Watchpoint (`watch_range`)

변수가 특정 범위 내에 있을 때만 중단합니다.

```bash
(gdb) watch_range temperature 50 100
(gdb) watch_range voltage 3.0 3.6
```

### 3. 특수 Watchpoint 시나리오

#### 3.1 스택 오버플로우 감지 (`watch_stack_overflow`)

스택 경계를 넘어서는 쓰기를 감지합니다.

```bash
(gdb) watch_stack_overflow 0x20001000
```

**출력 예시 (오버플로우 감지 시):**
```
!!! STACK OVERFLOW DETECTED !!!
Stack boundary violated at: 0x20001000
[스택 정보]
[레지스터 정보]
```

**주요 특징:**
- 주소 검증 포함
- `show_stack`, `show_regs` 함수 사용 (cm4_utils.gs 필요)
- `silent` 모드로 불필요한 출력 최소화

**주의사항:**
- `cm4_utils.gs`를 먼저 로드해야 합니다.
- 스크립트 로드 순서: `cm4_utils.gs` → `cm4_watchpoints.gs` → `cm4_debug.gs` → `cm4_freertos.gs`

#### 3.2 버퍼 오버플로우 감지 (`watch_buffer_overflow`)

버퍼 경계를 넘어서는 쓰기를 감지합니다.

```bash
(gdb) watch_buffer_overflow my_buffer 256
(gdb) watch_buffer_overflow data_buffer 1024
```

**출력 예시 (오버플로우 감지 시):**
```
!!! BUFFER OVERFLOW DETECTED !!!
Buffer boundary violated at: 0x20000100
Buffer start: 0x20000000
[메모리 덤프]
```

**주요 특징:**
- 입력 검증: 버퍼 크기 1-1MB 제한
- 주소 계산 검증
- `dump_mem` 함수 사용 (cm4_utils.gs 필요)
- `silent` 모드로 불필요한 출력 최소화

**주의사항:**
- `cm4_utils.gs`를 먼저 로드해야 합니다.
- 버퍼 크기는 1-1MB 사이여야 합니다.

#### 3.3 전역 변수 변경 추적 (`trace_global`)

전역 변수가 변경될 때마다 정보를 출력하고 자동으로 계속 실행합니다.

```bash
(gdb) trace_global g_my_counter
(gdb) trace_global g_state_machine
```

**출력 예시:**
```
[TRACE] g_my_counter changed at PC=0x08001234
  Old value: (unknown)
  New value: 42
  Call stack:
    #0  update_counter () at main.c:123
    #1  main () at main.c:45
```

**주요 특징:**
- 자동으로 계속 실행 (`continue`)
- 변경 시점의 PC 및 스택 트레이스 출력
- `silent` 모드로 불필요한 출력 최소화

**주의사항:**
- 변수 변경 빈도가 높은 경우 프로그램 실행 속도가 느려질 수 있습니다.
- `backtrace`는 스택이 손상된 경우 실패할 수 있지만 계속 진행합니다.

#### 3.4 특정 값 감시 (`watch_value`)

변수가 특정 값으로 변경될 때만 중단합니다.

```bash
(gdb) watch_value state 5
(gdb) watch_value counter 100
```

**출력 예시:**
```
=== Target Value Reached ===
state == 5
PC = 0x08001234
[스택 트레이스]
```

**주요 특징:**
- 조건부 watchpoint 사용
- 목표 값 도달 시 상세 정보 출력
- `silent` 모드로 불필요한 출력 최소화

### 4. Watchpoint 모니터링

#### 4.1 자동 정보 표시 (`watch_info_hook`)

Watchpoint가 트리거될 때마다 자동으로 상세 정보를 표시합니다.

```bash
(gdb) watch_info_hook
```

**출력 예시 (watchpoint 트리거 시):**
```
=== Watchpoint Triggered ===
Watchpoint #1
[Watchpoint 정보]
=== Current Context ===
PC = 0x08001234
LR = 0x08001245
=== Stack Trace ===
[스택 트레이스]
```

**주요 특징:**
- GDB 내부 변수 사용 (`$_is_breakpoint`, `$_is_watchpoint`, `$_watchpoint_num`)
- 자동으로 watchpoint 트리거 감지
- 상세 컨텍스트 정보 출력

**주의사항:**
- **GDB 7.0 이상이 필요합니다.** (내부 변수 지원)
- GDB 버전이 낮은 경우 이 기능이 작동하지 않을 수 있습니다.
- `backtrace`는 스택이 손상된 경우 실패할 수 있지만 계속 진행합니다.

#### 4.2 Watchpoint 통계 (`watch_stats`)

현재 설정된 watchpoint 통계를 표시합니다.

```bash
(gdb) watch_stats
```

### 5. Watchpoint 관리

#### 5.1 Watchpoint 일괄 삭제 (`clear_watchpoints`)

모든 watchpoint를 삭제합니다.

```bash
(gdb) clear_watchpoints
```

**출력 예시:**
```
Watchpoints cleared (attempted 100, actual number may vary)
```

**주요 특징:**
- 무한 루프 방지: 최대 반복 횟수 제한
- 존재하지 않는 watchpoint는 자동으로 무시
- 실제 삭제된 개수와 시도한 개수 차이 설명

#### 5.2 Watchpoint 일괄 활성화/비활성화

```bash
# 모든 watchpoint 비활성화
(gdb) disable_watchpoints

# 모든 watchpoint 활성화
(gdb) enable_watchpoints
```

**주요 특징:**
- 무한 루프 방지: 최대 반복 횟수 제한
- 존재하지 않는 watchpoint는 자동으로 무시
- 안전한 일괄 처리

### Watchpoint 사용 시나리오

#### 시나리오 1: 전역 변수 변경 추적

```bash
# 전역 변수 변경 추적 설정
(gdb) trace_global g_data_counter
(gdb) trace_global g_system_state

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- `g_data_counter`와 `g_system_state`가 변경될 때마다 정보가 출력됩니다.
- 프로그램은 자동으로 계속 실행됩니다.

#### 시나리오 2: 버퍼 오버플로우 감지

```bash
# 버퍼 오버플로우 감지 설정
(gdb) watch_buffer_overflow data_buffer 256
(gdb) watch_buffer_overflow temp_buffer 512

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- 버퍼 경계를 넘어서는 쓰기가 감지되면 자동으로 중단됩니다.
- 오버플로우 발생 시 상세 정보가 출력됩니다.

#### 시나리오 3: 스택 오버플로우 감지

```bash
# 스택 오버플로우 감지 설정
(gdb) watch_stack_overflow 0x20001000

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- 스택 경계를 넘어서는 쓰기가 감지되면 자동으로 중단됩니다.
- 오버플로우 발생 시 스택 및 레지스터 정보가 출력됩니다.

#### 시나리오 4: 조건부 Watchpoint

```bash
# 특정 값에 도달할 때만 중단
(gdb) watch_value state 5

# 범위 내 값 변경 감시
(gdb) watch_range temperature 50 100

# 프로그램 실행
(gdb) continue
```

이렇게 설정하면:
- `state`가 5가 될 때만 중단됩니다.
- `temperature`가 50-100 범위 내에서 변경될 때만 중단됩니다.

### 주의사항 및 제한사항

1. **하드웨어 Watchpoint 제한**
   - Cortex-M4는 일반적으로 **4개의 하드웨어 watchpoint**만 지원합니다.
   - `info watchpoints`로 현재 watchpoint 개수를 확인하세요.
   - 제한을 초과하면 GDB가 오류를 표시합니다.

2. **스크립트 의존성**
   - `watch_stack_overflow`: `show_stack`, `show_regs` 함수 필요 (cm4_utils.gs)
   - `watch_buffer_overflow`: `dump_mem` 함수 필요 (cm4_utils.gs)
   - 스크립트 로드 순서: `cm4_config.gs` → `cm4_utils.gs` → `cm4_watchpoints.gs` → `cm4_debug.gs` → `cm4_freertos.gs`

3. **GDB 버전 요구사항**
   - `watch_info_hook`: GDB 7.0 이상 필요 (내부 변수 지원)
   - 낮은 버전의 GDB에서는 이 기능이 작동하지 않을 수 있습니다.

4. **성능 고려사항**
   - `trace_global`과 같은 자동 계속 실행 기능은 프로그램 실행 속도를 느리게 할 수 있습니다.
   - 변수 변경 빈도가 높은 경우 주의하세요.

5. **입력 검증**
   - `watch_addr`: 주소 범위 검증 (0x00000001 ~ 0xFFFFFFFE)
   - `watch_buffer_overflow`: 버퍼 크기 검증 (1-1MB)
   - `watch_stack_overflow`: 주소 범위 검증

## OpenOCD 실행

### Linux (Ubuntu)

터미널에서 OpenOCD 실행:

```bash
# J-Link를 사용한 OpenOCD 실행
openocd -f interface/jlink.cfg -f target/stm32f4x.cfg

# 또는 절대 경로 사용
/usr/bin/openocd -f interface/jlink.cfg -f target/stm32f4x.cfg

# 사용자 정의 설정 파일 사용
openocd -f custom_openocd.cfg
```

### Windows 10/11

PowerShell 또는 CMD에서:

```powershell
# J-Link를 사용한 OpenOCD 실행
& "C:\OpenOCD\bin\openocd.exe" -f interface/jlink.cfg -f target/stm32f4x.cfg

# 또는 환경 변수 PATH에 추가된 경우
openocd -f interface/jlink.cfg -f target/stm32f4x.cfg

# 사용자 정의 설정 파일 사용
& "C:\OpenOCD\bin\openocd.exe" -f custom_openocd.cfg
```

## J-Link GDB Server 실행

### Linux (Ubuntu)

```bash
# J-Link GDB Server 실행
/opt/SEGGER/JLink/JLinkGDBServerCLExe -if SWD -device STM32F407VE -port 3333

# 또는 심볼릭 링크가 있는 경우
JLinkGDBServerCLExe -if SWD -device STM32F407VE -port 3333
```

### Windows 10/11

```powershell
# J-Link GDB Server 실행
& "C:\Program Files\SEGGER\JLink\JLinkGDBServerCL.exe" -if SWD -device STM32F407VE -port 3333

# 또는 환경 변수 PATH에 추가된 경우
JLinkGDBServerCL.exe -if SWD -device STM32F407VE -port 3333
```

## 파일 경로 주의사항

### Linux (Ubuntu)
- 경로 구분자: 슬래시 (`/`)
- 대소문자 구분: 예
- 절대 경로 예: `/home/user/project/cm4_utils.gs`
- 상대 경로 예: `./cm4_utils.gs` 또는 `cm4_utils.gs`

### Windows 10/11
- 경로 구분자: 백슬래시 (`\`) 또는 슬래시 (`/`)
- 대소문자 구분: 일반적으로 아니오 (NTFS는 대소문자 구분 가능하지만 기본적으로는 구분 안 함)
- 절대 경로 예: `C:\Users\user\project\cm4_utils.gs`
- 상대 경로 예: `.\cm4_utils.gs` 또는 `cm4_utils.gs`
- VS Code 설정에서 슬래시(`/`) 사용 권장 (크로스 플랫폼 호환성)

## Cortex-M4 특화 기능

### 하드웨어 Breakpoint
Cortex-M4는 최대 6개의 하드웨어 breakpoint를 지원합니다.
- `hb`: 하드웨어 breakpoint 설정
- `hbreak`: GDB 기본 명령어

### 하드웨어 Watchpoint
Cortex-M4는 일반적으로 4개의 하드웨어 watchpoint를 지원합니다.
- `watch`: Write watchpoint
- `rwatch`: Read watchpoint
- `awatch`: Access (read/write) watchpoint

### 특수 레지스터
- `XPSR`: 프로그램 상태 레지스터
  - IPSR 필드(비트 [8:0]): 현재 실행 중인 예외/인터럽트 번호 (ISR_NUMBER)
  - ISR_NUMBER 값: 3=HardFault, 4=MemManage, 5=BusFault, 6=UsageFault
- `CONTROL`: 제어 레지스터
- `BASEPRI`: 기본 우선순위 레지스터
- `FAULTMASK`: Fault 마스크 레지스터
- `PRIMASK`: 우선순위 마스크 레지스터

### System Control Block (SCB) 레지스터
SCB 레지스터는 Cortex-M4의 시스템 제어 및 Fault 상태를 관리합니다.
- `show_scb`: 현재 발생한 Fault에 해당하는 SCB 레지스터 정보를 표시
  - PSR의 IPSR 필드에서 ISR_NUMBER를 확인하여 해당 Fault 정보만 표시
  - HardFault가 Forced인 경우 원인 Fault(CFSR) 정보도 함께 표시
- `show_fault_status`: 현재 발생한 Fault 상태를 간단히 표시
- `show_systick`: SysTick 레지스터 정보 표시

**주요 SCB 레지스터:**
- `ICSR` (0xE000ED04): Interrupt Control and State Register
- `CFSR` (0xE000ED28): Configurable Fault Status Register
- `HFSR` (0xE000ED2C): Hard Fault Status Register
- `MMFAR` (0xE000ED34): Memory Management Fault Address Register
- `BFAR` (0xE000ED38): Bus Fault Address Register

## 주의사항

1. **하드웨어 Breakpoint 제한**: Cortex-M4는 최대 6개의 하드웨어 breakpoint만 지원합니다. 이를 초과하면 소프트웨어 breakpoint로 대체됩니다.

2. **Watchpoint 제한**: 일반적으로 4개의 하드웨어 watchpoint만 지원합니다. `info watchpoints`로 확인하세요.
   - Watchpoint 설정 함수들은 자동으로 하드웨어 제한을 안내합니다.
   - `watch_stack_overflow`, `watch_buffer_overflow` 등은 `cm4_utils.gs`의 함수를 사용하므로 스크립트 로드 순서를 지켜야 합니다.

3. **메모리 주소**: 스크립트의 기본 메모리 주소는 일반적인 Cortex-M4 MCU를 기준으로 합니다. 실제 MCU의 메모리 맵에 맞게 수정하세요.
   - Flash: 0x08000000 (일반적)
   - SRAM: 0x20000000 (일반적)
   - Peripheral: 0x40000000 (일반적)

4. **OpenOCD 명령어**: `monitor` 명령어는 OpenOCD와의 통신을 위해 필요합니다. 다른 GDB 서버를 사용하는 경우 명령어가 다를 수 있습니다.

5. **경로 문제**: Windows와 Linux 간 프로젝트를 공유할 때 경로 문제가 발생할 수 있습니다. 가능하면 상대 경로를 사용하거나 VS Code의 `${workspaceFolder}` 변수를 활용하세요.

6. **권한 문제 (Linux)**: J-Link 장치 접근 권한이 없는 경우 `udev` 규칙을 확인하고 사용자를 `plugdev` 그룹에 추가하세요.

7. **환경 변수 (Windows)**: Windows에서 명령어를 찾을 수 없는 경우 환경 변수 PATH를 확인하세요.

## 트러블슈팅

### Linux (Ubuntu)

#### J-Link 장치 인식 안 됨
```bash
# USB 장치 확인
lsusb | grep -i segger

# udev 규칙 확인
cat /etc/udev/rules.d/99-jlink.rules

# 권한 확인
groups
```

#### OpenOCD 권한 문제
```bash
# OpenOCD를 sudo 없이 실행하기 위해
sudo chmod +s /usr/bin/openocd
```

### Windows 10/11

#### 경로를 찾을 수 없음
```powershell
# 환경 변수 확인
$env:PATH

# 특정 실행 파일 찾기
Get-Command arm-none-eabi-gcc -ErrorAction SilentlyContinue
Get-Command openocd -ErrorAction SilentlyContinue
```

#### J-Link 드라이버 문제
- 장치 관리자에서 J-Link 장치 확인
- SEGGER J-Link 드라이버 재설치
- USB 케이블 및 포트 확인

## 프로젝트 상태 및 평가

### 구현 완료 상태

**Phase 1-6 전체 구현 완료:**
- ✅ Phase 1: FreeRTOS 환경 감지 및 컨텍스트 분석
- ✅ Phase 2: Pre-RTOS 분석 도구
- ✅ Phase 3: Post-RTOS 분석 도구
- ✅ Phase 4: 통합 진단 및 자동화 (Fault 분석 포함)
- ✅ Phase 5: 메모리 및 성능 분석
- ✅ Phase 6: 실시간 모니터링

**Fault 디버깅 개선 사항 (모두 구현 완료):**
- ✅ 우선순위 1: MPU 설정 확인, Stacked PC 소스 위치 표시, Fault Address 주변 메모리 덤프, Imprecise Bus Fault 분석
- ✅ 우선순위 2: Exception Priority Escalation 분석, Interrupt Priority 분석, 자동 로깅, Exception Nesting Depth 분석
- ✅ 우선순위 3: DWT 활용, 자동 Breakpoint on Fault

**코드 품질:**
- ✅ 총 86개 함수 구현
- ✅ 100% 함수 문서화
- ✅ GDB 10.2.90 호환성 검증 완료
- ✅ 모든 Tailoring 항목 중앙 관리 (`cm4_config.gs`)

### 코드 리뷰 결과

**주요 개선 사항 (완료):**
- ✅ Phase/Context 감지 로직 통합 (코드 중복 제거)
- ✅ GDB 변수 할당 문제 수정 (`$argN` → `eval` 사용)
- ✅ 불필요한 자기 할당 제거 (`set $xpsr = $xpsr` 등)
- ✅ IPSR 계산 수정 (`set $ipsr = $xpsr & 0x1FF`)
- ✅ 출력 문자열 간소화 및 전문성 향상

**코드 구조:**
- ✅ 명확한 파일 분리 (utils, debug, watchpoints, freertos, smart, performance)
- ✅ Phase별 논리적 그룹화
- ✅ 함수 재사용 및 모듈화
- ✅ 의존성 체인 명확

### 프로젝트 통계

- **스크립트 파일 수:** 7개 (`cm4_config.gs`, `cm4_utils.gs`, `cm4_watchpoints.gs`, `cm4_debug.gs`, `cm4_freertos.gs`, `cm4_smart.gs`, `cm4_performance.gs`)
- **총 코드 라인 수:** 약 8,000+ 라인
- **총 함수 수:** 86개
- **문서화 함수 수:** 100% (모든 함수에 `document` 섹션 존재)

## 추가 리소스

### 공식 문서
- [GDB 공식 문서](https://sourceware.org/gdb/documentation/)
- [ARM Cortex-M4 Technical Reference Manual](https://developer.arm.com/documentation/ddi0439/b/)
- [OpenOCD 사용자 가이드](http://openocd.org/doc/html/index.html)
- [SEGGER J-Link 사용자 가이드](https://www.segger.com/downloads/jlink/UM08001_JLink.pdf)
- [Cortex-Debug Extension 문서](https://github.com/Marus/cortex-debug)

### Fault 디버깅 참고 자료
- [MCUonEclipse - ARM Cortex-M HardFault 디버깅](https://mcuoneclipse.com/2015/07/05/debugging-arm-cortex-m-hard-faults-with-gdb-custom-command/)
- [Memfault Blog - Cortex-M HardFault 디버깅](https://interrupt.memfault.com/blog/cortex-m-hardfault-debug)
- [SEGGER KB - Ozone을 이용한 Cortex-M Fault 분석](https://kb.segger.com/Analyzing_Cortex-M_Faults_with_Ozone)

## 라이선스

이 프로젝트는 MIT License 하에 배포됩니다. 자세한 내용은 `LICENSE.txt` 파일을 참조하세요.

---

**최종 업데이트:** 2025-11-24  
**문서 버전:** 2.1 (성능 최적화 완료)

## 📝 변경 이력

### 2025-11-24

**주요 수정 사항:**

1. **`show_tasks` 함수 성능 최적화**
   - **strcmp 호출 완전 제거**: 문자열 비교를 `strlen` 기반 길이 비교로 대체
     - 함수 시작 시 1회만 `strlen` 호출 (루프 밖)
     - 루프 내부에서는 숫자 플래그(`$is_rich_mode`) 비교만 사용
   - **실제 타겟 검증 결과**: 약 2.5초 이내 실행 (30개 태스크 기준)
     - 최적화 전: 약 48~52초
     - 최적화 후: 약 2.5초 이내
     - **약 20배 성능 향상**
   - 불필요한 조건 비교 및 디버그 출력 제거
   - 모든 `[DBG]` 출력 주석 제거

2. **문서 업데이트**
   - `show_tasks` 함수의 성능 최적화 내용 반영
   - 실제 타겟 검증 결과 추가

### 2025-11-19

**주요 수정 사항:**

1. **포인터 산술 연산 수정**
   - 모든 `.gs` 파일에서 포인터 산술 연산에 `(char *)` 캐스팅 추가
   - GDB의 타입 정보 처리 문제로 인한 바이트 단위 오프셋 계산 오류 해결
   - 수정된 파일: `cm4_freertos.gs`, `cm4_utils.gs`, `cm4_debug.gs`, `cm4_smart.gs`, `cm4_watchpoints.gs`

2. **`break` 명령어 제거**
   - 모든 `.gs` 파일에서 루프 탈출용 `break` 명령어를 조건 변수로 교체
   - 실제 타겟 시스템에서 breakpoint가 설정되는 문제 해결
   - 수정된 파일: `cm4_freertos.gs`, `cm4_utils.gs`, `cm4_debug.gs`, `cm4_smart.gs`

3. **`show_tasks` 함수 개선**
   - `List_t` 구조체의 `xListEnd` 오프셋을 4에서 8로 수정 (6개 위치)
   - "Invalid TCB (NULL)" 오류 해결
   - 모든 리스트 순회 로직에 동일한 오프셋 적용

4. **문서 업데이트**
   - `show_tasks` 함수의 실제 구현에 맞게 README.md 업데이트
   - 제거된 옵션들 (`fast`, `minimal`, `max_tasks`, `priority_min`, `priority_max`, `state_filter`) 문서에서 제거
   - 현재 지원하는 모드 (`simple`, `rich`)만 문서화
