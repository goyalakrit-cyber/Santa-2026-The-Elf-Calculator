import streamlit as st

from elf_calculator import REGISTER_COUNT, calculate, create_puzzles, execute_program, solve_puzzle

st.set_page_config(page_title="Santa 2026 | Elf Calculator", page_icon="🎄", layout="wide")

st.markdown(
    """
    <style>
    :root { color-scheme: dark; }
    .stApp { background: radial-gradient(ellipse at 70% 0%, #163b2b 0, #0b2118 38%, #071a14 100%); }
    [data-testid="stSidebar"] { background: #091d16; border-right: 1px solid #264336; }
    h1, h2, h3 { letter-spacing: -.035em; }
    .eyebrow { color: #e9b949; font-size: .72rem; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
    .target { border: 1px solid #806831; background: #27311f; color: #f0c65e; border-radius: 9px;
              padding: .8rem 1rem; text-align: center; font: 700 1.15rem monospace; }
    .target.done { border-color: #4a896b; background: #173a2b; color: #8ed1b1; }
    .register { min-height: 74px; padding: 9px 10px; margin-bottom: 10px; border: 1px solid #284536;
                border-radius: 9px; background: #10291e; }
    .register.initial { border-color: #826a34; background: #292a1d; }
    .register .slot { color: #8da49a; font: 10px monospace; }
    .register .number { margin-top: 9px; color: #f6f1df; font: 700 18px monospace; overflow-wrap: anywhere; }
    .stButton > button[kind="primary"] { background: #e9b949; color: #163528; border: 0; font-weight: 800; }
    div[data-testid="stMetric"] { background: #10291e; padding: 12px 16px; border: 1px solid #284536; border-radius: 10px; }
    </style>
    """,
    unsafe_allow_html=True,
)

puzzles = create_puzzles(1000)

if "station_id" not in st.session_state:
    st.session_state.station_id = 1
if "loaded_station_id" not in st.session_state:
    st.session_state.loaded_station_id = 0

st.sidebar.markdown('<p class="eyebrow">Santa’s workshop · 2026</p>', unsafe_allow_html=True)
st.sidebar.title("Elf Calculator")
selected_id = st.sidebar.selectbox(
    "Toy-making station",
    options=range(1, len(puzzles) + 1),
    index=st.session_state.station_id - 1,
    format_func=lambda station_id: f"{station_id:03} · {puzzles[station_id - 1]['title']}",
)

if selected_id != st.session_state.loaded_station_id:
    st.session_state.station_id = selected_id
    st.session_state.loaded_station_id = selected_id
    st.session_state.registers = [None] * REGISTER_COUNT
    selected_puzzle = puzzles[selected_id - 1]
    st.session_state.registers[:len(selected_puzzle["initial"])] = selected_puzzle["initial"]
    st.session_state.instruction_count = 0
    st.session_state.program = None
    st.session_state.message = ""

puzzle = puzzles[selected_id - 1]
st.sidebar.caption(f"{len(puzzles):,} deterministic stations · 48 registers")
st.sidebar.markdown("---")
st.sidebar.markdown("**Station difficulty**")
st.sidebar.markdown(f"`{puzzle['difficulty']}`")
if st.sidebar.button("↺ Reset station", use_container_width=True):
    st.session_state.loaded_station_id = 0
    st.rerun()

st.markdown('<p class="eyebrow">North Pole production control</p>', unsafe_allow_html=True)
st.title(puzzle["title"])
st.caption(f"STATION {puzzle['id']:03} · Produce every target using exact integer arithmetic.")

registers = st.session_state.registers
completed = sum(target in registers for target in puzzle["targets"])
target_columns = st.columns(len(puzzle["targets"]) + 1)
for column, target in zip(target_columns, puzzle["targets"]):
    done = target in registers
    column.markdown(
        f'<div class="target{" done" if done else ""}">'
        f'{"✓ " if done else ""}{target}</div>',
        unsafe_allow_html=True,
    )
target_columns[-1].metric("Order complete", f"{completed} / {len(puzzle['targets'])}")

st.markdown("#### Storage bay · 48 registers")
register_columns = st.columns(8)
for slot, value in enumerate(registers):
    initial = slot < len(puzzle["initial"])
    register_columns[slot % 8].markdown(
        f'<div class="register{" initial" if initial else ""}>'
        f'<div class="slot">SLOT {slot + 1:02}</div>'
        f'<div class="number">{"—" if value is None else value}</div></div>',
        unsafe_allow_html=True,
    )

occupied = [slot for slot, value in enumerate(registers) if value is not None]
with st.form("instruction_form"):
    st.markdown("#### Write an instruction")
    left, operation_col, right, destination_col = st.columns([1.2, 1, 1.2, 1.4])
    slot_labels = {slot: f"Slot {slot + 1:02} · {registers[slot]}" for slot in occupied}
    a_slot = left.selectbox("First value", occupied, format_func=lambda slot: slot_labels[slot], key="a_slot")
    operation = operation_col.selectbox("Operation", ["+", "-", "*", "/"], format_func={
        "+": "Add  +", "-": "Subtract  −", "*": "Multiply  ×", "/": "Divide  ÷"
    }.__getitem__)
    b_slot = right.selectbox("Second value", occupied, format_func=lambda slot: slot_labels[slot], key="b_slot")
    destination = destination_col.selectbox(
        "Replace register",
        range(REGISTER_COUNT),
        format_func=lambda slot: f"Slot {slot + 1:02}",
        key="destination_slot",
    )
    submitted = st.form_submit_button("Apply instruction", type="primary", use_container_width=True)

if submitted:
    try:
        result = calculate(registers[a_slot], registers[b_slot], operation)
        registers[destination] = result
        st.session_state.instruction_count += 1
        st.session_state.message = f"Saved {result} in slot {destination + 1:02}."
    except ValueError as error:
        st.session_state.message = str(error)

if st.session_state.message:
    if "must be exact" in st.session_state.message or "Choose" in st.session_state.message or "outside" in st.session_state.message:
        st.error(st.session_state.message)
    else:
        st.success(st.session_state.message)

st.caption(f"Instructions used: {st.session_state.instruction_count}")
solve_col, run_col = st.columns([1, 1])
if solve_col.button("✦ Find shortest solution", type="primary", use_container_width=True):
    st.session_state.program = solve_puzzle(puzzle)

program = st.session_state.program
if program is not None:
    st.markdown(f"#### Shortest program · {len(program)} instruction(s)")
    for instruction in program:
        st.code(
            f"S{instruction['destination'] + 1:02} = "
            f"S{instruction['a'] + 1:02} {instruction['operation']} S{instruction['b'] + 1:02}",
            language="text",
        )
    if run_col.button("▶ Run program", use_container_width=True):
        st.session_state.registers = execute_program(puzzle, program)
        st.session_state.instruction_count = len(program)
        st.session_state.message = "Program complete — targets produced."
        st.rerun()
else:
    run_col.button("▶ Run program", disabled=True, use_container_width=True)
