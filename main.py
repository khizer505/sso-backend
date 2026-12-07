from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import (
    create_engine, Column, Integer, String, Numeric,
    Boolean, ForeignKey, Text
)
from sqlalchemy.orm import sessionmaker, declarative_base, Session
from pydantic import BaseModel
from typing import Optional
from fastapi import Query

# --- Database connection ---
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:admin123@localhost:5432/teacher_allocation")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

# --- MODELS ---
class Program(Base):
    __tablename__ = "programs"
    id         = Column(Integer, primary_key=True, index=True)
    code       = Column(String(20), unique=True, nullable=False)
    name       = Column(String(120), nullable=False)

class Subject(Base):
    __tablename__ = "subjects"
    id           = Column(Integer, primary_key=True, index=True)
    code         = Column(String(20), unique=True, nullable=False)
    name         = Column(String(120), nullable=False)
    credit_hours = Column(Numeric(3, 1), nullable=False)
    is_lab       = Column(Boolean, default=False)

class ProgramSubject(Base):
    __tablename__ = "program_subjects"
    id         = Column(Integer, primary_key=True, index=True)
    program_id = Column(Integer, ForeignKey("programs.id", ondelete="CASCADE"), nullable=False)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    semester   = Column(Integer, nullable=False)
    sections   = Column(Integer, default=1) # Deprecated, but we'll leave it to avoid errors
    section    = Column(String(10), default="A") # <--- ADD THIS LINE

class Teacher(Base):
    __tablename__ = "teachers"
    id            = Column(Integer, primary_key=True, index=True)
    name          = Column(String(120), nullable=False)
    department    = Column(String(120))
    qualification = Column(String(200))
    max_workload  = Column(Numeric(5, 1), default=12)
    is_available  = Column(Boolean, default=True)
    is_lab_engineer = Column(Boolean, default=False)

class TeacherSubject(Base):
    __tablename__ = "teacher_subjects"
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), primary_key=True)
    subject_id = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), primary_key=True)

class TeacherExperience(Base):
    __tablename__ = "teacher_experience"
    id          = Column(Integer, primary_key=True, index=True)
    teacher_id  = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False)
    subject_id  = Column(Integer, ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False)
    program_id  = Column(Integer, ForeignKey("programs.id", ondelete="CASCADE"), nullable=False)
    semester    = Column(Integer, nullable=False)
    times_taught = Column(Integer, default=1)

class Allocation(Base):
    __tablename__ = "allocations"
    id                 = Column(Integer, primary_key=True, index=True)
    program_subject_id = Column(Integer, ForeignKey("program_subjects.id", ondelete="CASCADE"),
                                nullable=False, unique=True)
    teacher_id         = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False)
    score              = Column(Numeric(6, 3))
    status             = Column(String(20), default="proposed")
    reason             = Column(Text)

# --- Create tables if they don't exist ---
Base.metadata.create_all(bind=engine)

# --- App ---
app = FastAPI(title="Teacher Allocation System")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Dependency: get a database session ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Pydantic schemas ---
class TeacherCreate(BaseModel):
    name: str
    department: Optional[str] = None
    qualification: Optional[str] = None
    max_workload: float = 12.0
    is_available: bool = True
    is_lab_engineer: bool = False

class ProgramCreate(BaseModel):
    code: str
    name: str

class SubjectCreate(BaseModel):
    code: str
    name: str
    credit_hours: float
    is_lab: bool = False

class ProgramSubjectCreate(BaseModel):
    program_id: int
    subject_id: int
    semester: int
    sections: int = 1
    section: str = "A" 

class TeacherSubjectCreate(BaseModel):
    teacher_id: int
    subject_id: int

class TeacherExperienceCreate(BaseModel):
    teacher_id: int
    subject_id: int
    program_id: int
    semester: int
    times_taught: int = 1

class TimeSlotCreate(BaseModel):
    day: str
    start_time: str
    end_time: str
    period_no: int

class RoomCreate(BaseModel):
    block: str
    floor: str
    room_code: str
    capacity: int = 40

# --- Endpoints ---
@app.get("/")
def home():
    return {"status": "running", "message": "Teacher Allocation System is alive"}

# --- Teachers ---
@app.post("/teachers")
def create_teacher(teacher: TeacherCreate, db: Session = Depends(get_db)):
    new_teacher = Teacher(
        name=teacher.name, department=teacher.department, qualification=teacher.qualification,
        max_workload=teacher.max_workload, is_available=teacher.is_available, is_lab_engineer=teacher.is_lab_engineer
    )
    db.add(new_teacher)
    db.commit()
    db.refresh(new_teacher)
    return {"id": new_teacher.id, "name": new_teacher.name, "message": "Teacher added"}

@app.get("/teachers")
def list_teachers(db: Session = Depends(get_db)):
    teachers = db.query(Teacher).all()
    return [
        {"id": t.id, "name": t.name, "department": t.department, "qualification": t.qualification, 
         "max_workload": float(t.max_workload), "is_lab_engineer": t.is_lab_engineer}
        for t in teachers
    ]

@app.delete("/teachers/{teacher_id}")
def delete_teacher(teacher_id: int, db: Session = Depends(get_db)):
    teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if teacher:
        db.delete(teacher)
        db.commit()
        return {"message": "Teacher deleted"}
    raise HTTPException(status_code=404, detail="Teacher not found")

# --- Programs ---
@app.post("/programs")
def create_program(program: ProgramCreate, db: Session = Depends(get_db)):
    new_program = Program(code=program.code, name=program.name)
    db.add(new_program)
    db.commit()
    db.refresh(new_program)
    return {"id": new_program.id, "code": new_program.code, "message": "Program added"}

@app.get("/programs")
def list_programs(db: Session = Depends(get_db)):
    programs = db.query(Program).all()
    return [{"id": p.id, "code": p.code, "name": p.name} for p in programs]

@app.delete("/programs/{program_id}")
def delete_program(program_id: int, db: Session = Depends(get_db)):
    program = db.query(Program).filter(Program.id == program_id).first()
    if program:
        db.delete(program)
        db.commit()
        return {"message": "Program deleted"}
    raise HTTPException(status_code=404, detail="Program not found")

# --- Subjects ---
@app.post("/subjects")
def create_subject(subject: SubjectCreate, db: Session = Depends(get_db)):
    new_subject = Subject(code=subject.code, name=subject.name, credit_hours=subject.credit_hours, is_lab=subject.is_lab)
    db.add(new_subject)
    db.commit()
    db.refresh(new_subject)
    return {"id": new_subject.id, "code": new_subject.code, "message": "Subject added"}

@app.get("/subjects")
def list_subjects(db: Session = Depends(get_db)):
    subjects = db.query(Subject).all()
    return [{"id": s.id, "code": s.code, "name": s.name, "credit_hours": float(s.credit_hours), "is_lab": s.is_lab} for s in subjects]

@app.delete("/subjects/{subject_id}")
def delete_subject(subject_id: int, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if subject:
        db.delete(subject)
        db.commit()
        return {"message": "Subject deleted"}
    raise HTTPException(status_code=404, detail="Subject not found")

@app.post("/program-subjects")
def create_program_subject(ps: ProgramSubjectCreate, db: Session = Depends(get_db)):
    new_ps = ProgramSubject(
        program_id=ps.program_id, 
        subject_id=ps.subject_id, 
        semester=ps.semester, 
        sections=ps.sections,
        section=ps.section # <--- ADD THIS
    )
    db.add(new_ps)
    db.commit()
    db.refresh(new_ps)
    return {"id": new_ps.id, "message": "Program-subject slot added"}
@app.get("/program-subjects")
def list_program_subjects(db: Session = Depends(get_db)):
    slots = db.query(ProgramSubject).all()
    return [
        {
            "id": s.id, 
            "program_id": s.program_id, 
            "subject_id": s.subject_id, 
            "semester": s.semester, 
            "section": s.section, # <--- ADD THIS
            "sections": s.sections
        } 
        for s in slots
    ]

# --- Qualifications & Experience ---
@app.post("/teacher-subjects")
def add_qualification(data: TeacherSubjectCreate, db: Session = Depends(get_db)):
    existing = db.query(TeacherSubject).filter_by(teacher_id=data.teacher_id, subject_id=data.subject_id).first()
    if existing: return {"message": "Teacher is already qualified for this subject"}
    new_qual = TeacherSubject(teacher_id=data.teacher_id, subject_id=data.subject_id)
    db.add(new_qual)
    db.commit()
    return {"message": "Qualification added"}

@app.post("/teacher-experience")
def add_experience(data: TeacherExperienceCreate, db: Session = Depends(get_db)):
    existing = db.query(TeacherExperience).filter_by(
        teacher_id=data.teacher_id, subject_id=data.subject_id, program_id=data.program_id, semester=data.semester
    ).first()
    if existing:
        existing.times_taught += data.times_taught
        db.commit()
        return {"message": "Experience updated", "times_taught": existing.times_taught}
    
    new_exp = TeacherExperience(
        teacher_id=data.teacher_id, subject_id=data.subject_id, program_id=data.program_id, semester=data.semester, times_taught=data.times_taught
    )
    db.add(new_exp)
    db.commit()
    return {"message": "Experience added"}

@app.get("/teacher-experience")
def list_experience(db: Session = Depends(get_db)):
    results = db.query(TeacherExperience, Teacher, Subject, Program).join(
        Teacher, TeacherExperience.teacher_id == Teacher.id
    ).join(Subject, TeacherExperience.subject_id == Subject.id
    ).join(Program, TeacherExperience.program_id == Program.id).all()
    return [{"id": exp.id, "teacher_name": t.name, "subject_name": s.name, "program_code": p.code, "semester": exp.semester, "times_taught": exp.times_taught} for exp, t, s, p in results]

# --- AI SCORER LOGIC ---
@app.get("/slots/{slot_id}/candidates")
def get_candidates(slot_id: int, db: Session = Depends(get_db)):
    slot = db.query(ProgramSubject).filter(ProgramSubject.id == slot_id).first()
    if not slot: raise HTTPException(status_code=404, detail="Slot not found")
    
    teachers = db.query(Teacher).all()
    candidates = []

    for t in teachers:
        if slot.subject_id:
            subject = db.query(Subject).filter(Subject.id == slot.subject_id).first()
            if subject.is_lab and not t.is_lab_engineer: continue
            if not subject.is_lab and t.is_lab_engineer: continue

        is_qualified = db.query(TeacherSubject).filter_by(teacher_id=t.id, subject_id=slot.subject_id).first() is not None
        if not is_qualified: continue

        score = 0
        reasons = []

        score += 30
        reasons.append("Qualified for subject (+30)")

        exact_exp = db.query(TeacherExperience).filter_by(
            teacher_id=t.id, subject_id=slot.subject_id, program_id=slot.program_id, semester=slot.semester
        ).first()
        
        if exact_exp:
            points = min(exact_exp.times_taught * 20, 40)
            score += points
            reasons.append(f"Taught exact subject in this program & semester {exact_exp.times_taught} time(s) (+{points})")

        program_exp = db.query(TeacherExperience).filter_by(teacher_id=t.id, program_id=slot.program_id).first()
        if program_exp and not exact_exp:
            score += 15
            reasons.append("Taught in this program before (+15)")

        if not exact_exp and not program_exp: reasons.append("No prior experience in this program (0)")

        if t.is_available:
            score += 15
            reasons.append("Available for assignment (+15)")

        candidates.append({"teacher_id": t.id, "teacher_name": t.name, "score": score, "reasons": reasons})

    candidates.sort(key=lambda x: x["score"], reverse=True)
    return {"slot_id": slot.id, "subject": f"Subject ID {slot.subject_id}", "program_id": slot.program_id, "semester": slot.semester, "candidates": candidates}

@app.post("/allocate")
def allocate_teachers(
    max_teachers: int = Query(None, description="Limit the number of teachers used"),
    program_code: str = Query(None, description="Filter by program code (e.g., BSSE)"),
    semester: int = Query(None, description="Filter by semester"),
    db: Session = Depends(get_db)
):
    # 1. Clear old proposed allocations
    db.query(Allocation).filter(Allocation.status == 'proposed').delete()
    db.commit()

    # 2. Get slots (apply filters)
    slots_query = db.query(ProgramSubject)
    if program_code:
        prog = db.query(Program).filter(Program.code == program_code).first()
        if prog:
            slots_query = slots_query.filter(ProgramSubject.program_id == prog.id)
    if semester:
        slots_query = slots_query.filter(ProgramSubject.semester == semester)
    slots = slots_query.all()

    # 3. Get teachers (apply max limit if requested)
    teachers_query = db.query(Teacher).filter(Teacher.is_available == True)
    if max_teachers:
        teachers_query = teachers_query.limit(max_teachers)
    all_teachers = teachers_query.all()
    
    teacher_dict = {t.id: t for t in all_teachers}
    teacher_workload = {t.id: 0.0 for t in all_teachers}
    all_possible_assignments = []

    # 4. Build possible pairings
    for slot in slots:
        subject = db.query(Subject).filter(Subject.id == slot.subject_id).first()
        if not subject: continue
            
        for t in all_teachers:
            is_qualified = db.query(TeacherSubject).filter_by(teacher_id=t.id, subject_id=slot.subject_id).first()
            if not is_qualified: continue
            
            if subject.is_lab and not t.is_lab_engineer: continue
            if not subject.is_lab and t.is_lab_engineer: continue

            score = 30
            exact_exp = db.query(TeacherExperience).filter_by(
                teacher_id=t.id, subject_id=slot.subject_id, program_id=slot.program_id, semester=slot.semester
            ).first()
            
            if exact_exp:
                score += min(exact_exp.times_taught * 20, 40)
            else:
                prog_exp = db.query(TeacherExperience).filter_by(teacher_id=t.id, program_id=slot.program_id).first()
                if prog_exp: score += 15
                    
            score += 15 # Available
                
            all_possible_assignments.append({
                "slot_id": slot.id, 
                "teacher_id": t.id, 
                "score": score, 
                "credits": float(subject.credit_hours)
            })

    # 5. Assign
    all_possible_assignments.sort(key=lambda x: x["score"], reverse=True)
    assigned_slots = set()
    
    for assignment in all_possible_assignments:
        slot_id = assignment["slot_id"]
        teacher_id = assignment["teacher_id"]
        score = assignment["score"]
        credits = assignment["credits"]

        if slot_id in assigned_slots: continue

        if teacher_workload[teacher_id] + credits > float(teacher_dict[teacher_id].max_workload):
            continue 

        new_allocation = Allocation(
            program_subject_id=slot_id, 
            teacher_id=teacher_id, 
            score=score, 
            status="proposed", 
            reason="Auto-allocated"
        )
        db.add(new_allocation)
        assigned_slots.add(slot_id)
        teacher_workload[teacher_id] += credits

    db.commit()
    return {"message": f"Allocation complete. {len(assigned_slots)} slots filled using up to {len(all_teachers)} teachers."}
@app.get("/allocations")
def get_allocations(db: Session = Depends(get_db)):
    results = db.query(Allocation, Program, ProgramSubject, Subject, Teacher).join(
        ProgramSubject, Allocation.program_subject_id == ProgramSubject.id
    ).join(Program, ProgramSubject.program_id == Program.id
    ).join(Subject, ProgramSubject.subject_id == Subject.id
    ).join(Teacher, Allocation.teacher_id == Teacher.id).all()

    output = []
    for alloc, prog, ps, subj, teach in results:
        output.append({
            "id": alloc.id, "program": prog.code, "semester": ps.semester, "section": ps.section, "subject": subj.name, "teacher": teach.name, "score": float(alloc.score) if alloc.score else 0
        })
    return output

    # --- UPDATE endpoints for editing ---
@app.put("/teachers/{teacher_id}")
def update_teacher(teacher_id: int, teacher: TeacherCreate, db: Session = Depends(get_db)):
    db_teacher = db.query(Teacher).filter(Teacher.id == teacher_id).first()
    if not db_teacher: raise HTTPException(status_code=404, detail="Teacher not found")
    db_teacher.name = teacher.name
    db_teacher.department = teacher.department
    db_teacher.qualification = teacher.qualification
    db_teacher.max_workload = teacher.max_workload
    db_teacher.is_lab_engineer = teacher.is_lab_engineer
    db.commit()
    return {"message": "Teacher updated"}

@app.put("/subjects/{subject_id}")
def update_subject(subject_id: int, subject: SubjectCreate, db: Session = Depends(get_db)):
    db_subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not db_subject: raise HTTPException(status_code=404, detail="Subject not found")
    db_subject.code = subject.code
    db_subject.name = subject.name
    db_subject.credit_hours = subject.credit_hours
    db_subject.is_lab = subject.is_lab
    db.commit()
    return {"message": "Subject updated"}

@app.put("/programs/{program_id}")
def update_program(program_id: int, program: ProgramCreate, db: Session = Depends(get_db)):
    db_program = db.query(Program).filter(Program.id == program_id).first()
    if not db_program: raise HTTPException(status_code=404, detail="Program not found")
    db_program.code = program.code
    db_program.name = program.name
    db.commit()
    return {"message": "Program updated"}

@app.delete("/program-subjects/{slot_id}")
def delete_program_subject(slot_id: int, db: Session = Depends(get_db)):
    slot = db.query(ProgramSubject).filter(ProgramSubject.id == slot_id).first()
    if slot:
        db.delete(slot)
        db.commit()
        return {"message": "Slot deleted"}
    raise HTTPException(status_code=404, detail="Slot not found")

@app.get("/allocations")
def get_allocations(db: Session = Depends(get_db)):
    # outerjoin ensures we get ALL slots, even those with no allocation
    results = db.query(ProgramSubject, Program, Subject, Allocation, Teacher).join(
        Program, ProgramSubject.program_id == Program.id
    ).join(
        Subject, ProgramSubject.subject_id == Subject.id
    ).outerjoin(
        Allocation, ProgramSubject.id == Allocation.program_subject_id
    ).outerjoin(
        Teacher, Allocation.teacher_id == Teacher.id
    ).all()

    output = []
    for ps, prog, subj, alloc, teach in results:
        output.append({
            "id": ps.id,
            "program": prog.code,
            "semester": ps.semester,
            "subject": subj.name,
            "subject_code": subj.code,
            "teacher": teach.name if teach else None, # None means unassigned
            "score": float(alloc.score) if alloc and alloc.score else None
        })
    return output

@app.get("/allocation-insights")
def get_insights(db: Session = Depends(get_db)):
    total_slots = db.query(ProgramSubject).count()
    assigned_slots = db.query(Allocation).count()
    unassigned = total_slots - assigned_slots
    
    teachers = db.query(Teacher).all()
    overloaded = 0
    
    for t in teachers:
        allocs = db.query(Allocation).filter(Allocation.teacher_id == t.id).all()
        total_credits = 0.0
        
        for a in allocs:
            ps = db.query(ProgramSubject).filter(ProgramSubject.id == a.program_subject_id).first()
            if ps:
                subj = db.query(Subject).filter(Subject.id == ps.subject_id).first()
                if subj:
                    total_credits += float(subj.credit_hours)
                    
        if total_credits >= float(t.max_workload) * 0.9:
            overloaded += 1

    return {
        "total_slots": total_slots,
        "assigned": assigned_slots,
        "unassigned": unassigned,
        "overloaded_teachers": overloaded

    }

@app.get("/teacher-workload")
def get_teacher_workload(db: Session = Depends(get_db)):
    teachers = db.query(Teacher).all()
    result = []

    for t in teachers:
        # Get all allocations for this teacher
        allocs = db.query(Allocation).filter(Allocation.teacher_id == t.id).all()
        
        if not allocs:
            continue # Skip teachers with no assignments

        total_credits = 0.0
        assignments = []

        for a in allocs:
            # Get the slot details
            ps = db.query(ProgramSubject).filter(ProgramSubject.id == a.program_subject_id).first()
            if ps:
                subj = db.query(Subject).filter(Subject.id == ps.subject_id).first()
                prog = db.query(Program).filter(Program.id == ps.program_id).first()
                
                if subj and prog:
                    total_credits += float(subj.credit_hours)
                    assignments.append({
                        "program": prog.code,
                        "semester": ps.semester,
                        "section": ps.section,
                        "subject": subj.name,
                        "subject_code": subj.code,
                        "credits": float(subj.credit_hours)
                    })

        result.append({
            "teacher_name": t.name,
            "is_lab_engineer": t.is_lab_engineer,
            "total_credits": total_credits,
            "max_workload": float(t.max_workload),
            "assignments": assignments
        })

    # Sort by highest workload first
    result.sort(key=lambda x: x["total_credits"], reverse=True)
    return result

from fastapi import Query

@app.get("/staffing-requirements")
def get_staffing_requirements(
    theory_workload: float = Query(16.0), 
    lab_workload: float = Query(16.0), 
    db: Session = Depends(get_db)
):
    # 1. Get current total slots and their credit hours
    slots = db.query(ProgramSubject).all()
    
    theory_credits_needed = 0
    lab_credits_needed = 0
    
    for slot in slots:
        subject = db.query(Subject).filter(Subject.id == slot.subject_id).first()
        if subject:
            if subject.is_lab:
                lab_credits_needed += float(subject.credit_hours)
            else:
                theory_credits_needed += float(subject.credit_hours)

    # 2. Get current teachers
    teachers = db.query(Teacher).all()
    current_theory = sum(1 for t in teachers if not t.is_lab_engineer)
    current_lab = sum(1 for t in teachers if t.is_lab_engineer)

    # 3. Calculate minimum required based on user inputs
    import math
    # Prevent division by zero
    safe_theory_limit = theory_workload if theory_workload > 0 else 1
    safe_lab_limit = lab_workload if lab_workload > 0 else 1

    min_theory = math.ceil(theory_credits_needed / safe_theory_limit)
    min_lab = math.ceil(lab_credits_needed / safe_lab_limit)

    return {
        "total_slots": len(slots),
        "theory_credits_needed": theory_credits_needed,
        "lab_credits_needed": lab_credits_needed,
        "current_theory_teachers": current_theory,
        "current_lab_engineers": current_lab,
        "min_theory_teachers": min_theory,
        "min_lab_engineers": min_lab,
        "has_enough_theory": current_theory >= min_theory,
        "has_enough_lab": current_lab >= min_lab
    }

# --- Time Slots ---
@app.post("/time-slots")
def create_time_slot(slot: TimeSlotCreate, db: Session = Depends(get_db)):
    new_slot = TimeSlot(**slot.dict())
    db.add(new_slot)
    db.commit()
    db.refresh(new_slot)
    return {"id": new_slot.id, "message": "Time slot created"}

@app.get("/time-slots")
def list_time_slots(db: Session = Depends(get_db)):
    slots = db.query(TimeSlot).order_by(TimeSlot.day, TimeSlot.period_no).all()
    return [{"id": s.id, "day": s.day, "start_time": s.start_time, "end_time": s.end_time, "period_no": s.period_no} for s in slots]

@app.delete("/time-slots/{slot_id}")
def delete_time_slot(slot_id: int, db: Session = Depends(get_db)):
    slot = db.query(TimeSlot).filter(TimeSlot.id == slot_id).first()
    if not slot: raise HTTPException(status_code=404, detail="Time slot not found")
    db.delete(slot); db.commit()
    return {"message": "Deleted"}

# --- Rooms ---
@app.post("/rooms")
def create_room(room: RoomCreate, db: Session = Depends(get_db)):
    new_room = Room(**room.dict())
    db.add(new_room)
    db.commit()
    db.refresh(new_room)
    return {"id": new_room.id, "message": "Room created"}

@app.get("/rooms")
def list_rooms(db: Session = Depends(get_db)):
    rooms = db.query(Room).order_by(Room.block, Room.floor, Room.room_code).all()
    return [{"id": r.id, "block": r.block, "floor": r.floor, "room_code": r.room_code, "capacity": r.capacity} for r in rooms]

@app.delete("/rooms/{room_id}")
def delete_room(room_id: int, db: Session = Depends(get_db)):
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room: raise HTTPException(status_code=404, detail="Room not found")
    db.delete(room); db.commit()
    return {"message": "Deleted"}

@app.post("/seed-timetable-data")
def seed_timetable_data(db: Session = Depends(get_db)):
    # Only seed if empty
    if db.query(TimeSlot).count() == 0:
        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
        periods = [(1, "09:00", "10:00"), (2, "10:00", "11:00"), (3, "11:30", "12:30"), (4, "12:30", "13:30")]
        for day in days:
            for pno, start, end in periods:
                db.add(TimeSlot(day=day, start_time=start, end_time=end, period_no=pno))

    if db.query(Room).count() == 0:
        blocks = ["A", "F", "J", "P"]
        floors = ["Ground", "1", "2", "3"]
        for block in blocks:
            for floor in floors:
                for room_no in range(1, 6):  # 5 rooms per floor
                    code = f"{block}-{floor[:1]}-{room_no:02d}"
                    db.add(Room(block=block, floor=floor, room_code=code, capacity=40))
    
    db.commit()
    return {
        "message": "Seeded successfully",
        "time_slots": db.query(TimeSlot).count(),
        "rooms": db.query(Room).count()
    }

    # ============ AI CHAT FEATURE ============
import os
import json
from groq import Groq
from pydantic import BaseModel

os.environ["GROQ_API_KEY"] = os.getenv("GROQ_API_KEY", "")
client = Groq()

class ChatMessage(BaseModel):
    message: str
    history: list = [] 

@app.post("/chat")
async def chat_with_ai(chat: ChatMessage):
    tools = [
        {
            "type": "function",
            "function": {
                "name": "create_teacher",
                "description": "Add a new teacher to the system",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "name": {"type": "string", "description": "Teacher full name"},
                        "department": {"type": "string"},
                        "qualification": {"type": "string"},
                        "max_workload": {"type": "number", "default": 12}
                    },
                    "required": ["name"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "create_program",
                "description": "Add a new program (e.g., BSSE, BSCS)",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "code": {"type": "string"},
                        "name": {"type": "string"}
                    },
                    "required": ["code", "name"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "create_subject",
                "description": "Add a new subject/course",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "code": {"type": "string"},
                        "name": {"type": "string"},
                        "credit_hours": {"type": "number", "default": 3}
                    },
                    "required": ["code", "name"]
                }
            }
        },
               {
            "type": "function",
            "function": {
                "name": "generate_allocation",
                "description": "Run the AI allocation engine to assign teachers to subjects. Can be filtered by max teachers, program, and semester.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "max_teachers": {"type": "integer", "description": "Limit the number of teachers to use (e.g., 3)"},
                        "program_code": {"type": "string", "description": "Filter by program code, e.g., BSSE or BSCS"},
                        "semester": {"type": "integer", "description": "Filter by semester number (1 to 8)"}
                    }
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "list_teachers",
                "description": "Show all teachers in the system",
                "parameters": {"type": "object", "properties": {}}
            }
        },
                {
            "type": "function",
            "function": {
                "name": "get_allocation_insights",
                "description": "Get statistics about the allocation: total slots, assigned slots, unassigned slots, and overloaded teachers.",
                "parameters": {"type": "object", "properties": {}}
            }
        },
                {
            "type": "function",
            "function": {
                "name": "get_system_stats",
                "description": "Get exact counts from the database: total teachers, total subjects, total slots, and how many slots are unassigned.",
                "parameters": {"type": "object", "properties": {}}
            }
        }
    ]

    response = client.chat.completions.create(
model="openai/gpt-oss-120b",
        messages=[
        {"role": "system", "content": """You are a smart SSO assistant for a university.
RULES:
1. Before calling a 'create' tool, CHECK if the user provided all required information.
2. IF the user asks for stats or numbers, use 'get_system_stats'.
3. IF the user wants to generate a plan, use 'generate_allocation'. 
4. If the user says "X teachers and Y subjects", pass X into 'max_teachers' and Y into 'max_subjects'.
5. If the user names specific teachers, pass their exact names into the 'teacher_names' list.
6. If the user specifies a program or semester, use 'program_code' and 'semester'.
"""},  *chat.history,         {"role": "user", "content": chat.message}
        ],
        tools=tools,
        tool_choice="auto"
    )

    message = response.choices[0].message
    if message.tool_calls:
        for tool_call in message.tool_calls:
            func_name = tool_call.function.name
            args = json.loads(tool_call.function.arguments)

            db = SessionLocal()
            try:
                if func_name == "create_teacher":
                    # 1. Extract safely
                    t_name = args.get("name")
                    t_dept = args.get("department", "")
                    t_qual = args.get("qualification", "")
                    t_work = args.get("max_workload", 12.0)
                    
                    # 2. Prevent duplicate teachers (optional but good)
                    if not t_name:
                        return {"reply": "⚠️ I need a teacher name."}
                        
                    existing = db.query(Teacher).filter(Teacher.name == t_name).first()
                    if existing:
                        return {"reply": f"⚠️ Teacher **{t_name}** already exists (ID: {existing.id})."}

                    # 3. Create safely
                    new_teacher = Teacher(
                        name=t_name, 
                        department=t_dept, 
                        qualification=t_qual, 
                        max_workload=t_work,
                        is_available=True, 
                        is_lab_engineer=False
                    )
                    db.add(new_teacher)
                    db.commit()
                    db.refresh(new_teacher)
                    return {"reply": f"✅ Teacher **{new_teacher.name}** added (ID: {new_teacher.id})"}

                elif func_name == "create_program":
                    p_code = args.get("code")
                    p_name = args.get("name", "")
                    if not p_code:
                        return {"reply": "⚠️ I need a program code (e.g., BSSE)."}
                        
                    existing = db.query(Program).filter(Program.code == p_code).first()
                    if existing:
                        return {"reply": f"⚠️ Program **{p_code}** already exists (ID: {existing.id})."}
                        
                    new_prog = Program(code=p_code, name=p_name)
                    db.add(new_prog)
                    db.commit()
                    db.refresh(new_prog)
                    return {"reply": f"✅ Program **{new_prog.code}** added"}

                elif func_name == "create_subject":
                    s_code = args.get("code")
                    s_name = args.get("name", "")
                    s_credits = args.get("credit_hours", 3.0)
                    if not s_code:
                        return {"reply": "⚠️ I need a subject code (e.g., CS-101)."}
                        
                    existing = db.query(Subject).filter(Subject.code == s_code).first()
                    if existing:
                        return {"reply": f"⚠️ Subject **{s_code}** already exists (ID: {existing.id})."}
                        
                    new_subj = Subject(code=s_code, name=s_name, credit_hours=s_credits, is_lab=False)
                    db.add(new_subj)
                    db.commit()
                    db.refresh(new_subj)
                    return {"reply": f"✅ Subject **{new_subj.name}** added"}               

                elif func_name == "get_system_stats":
                    total_teachers = db.query(Teacher).count()
                    total_subjects = db.query(Subject).count()
                    total_slots = db.query(ProgramSubject).count()
                    assigned_slots = db.query(Allocation).count()
                    unassigned_slots = total_slots - assigned_slots
                    return {"reply": f"📊 **System Stats:**\n\n• Total Teachers: {total_teachers}\n• Total Subjects: {total_subjects}\n• Total Slots: {total_slots}\n• Assigned Slots: {assigned_slots}\n• Unassigned Slots: {unassigned_slots}"}

                elif func_name == "generate_allocation":
                    max_t = args.get("max_teachers")
                    max_s = args.get("max_subjects")
                    prog = args.get("program_code")
                    sem = args.get("semester")
                    specific_teachers = args.get("teacher_names")

                    db.query(Allocation).filter(Allocation.status == 'proposed').delete()
                    db.commit()

                    # Get Teachers
                    teachers_query = db.query(Teacher).filter(Teacher.is_available == True)
                    if specific_teachers and len(specific_teachers) > 0:
                        teachers_query = teachers_query.filter(Teacher.name.in_(specific_teachers))
                    elif max_t:
                        teachers_query = teachers_query.limit(max_t)
                    all_teachers = teachers_query.all()
                    
                    if not all_teachers:
                        return {"reply": "⚠️ No teachers matched your criteria."}

                    # Get Slots
                    slots_query = db.query(ProgramSubject)
                    if prog:
                        p = db.query(Program).filter(Program.code == prog).first()
                        if p: slots_query = slots_query.filter(ProgramSubject.program_id == p.id)
                    if sem:
                        slots_query = slots_query.filter(ProgramSubject.semester == sem)
                    slots = slots_query.all()

                    # ONLY KEEP SLOTS THAT AT LEAST ONE OF THE SELECTED TEACHERS CAN TEACH
                    valid_slots = []
                    for slot in slots:
                        for t in all_teachers:
                            is_qualified = db.query(TeacherSubject).filter_by(teacher_id=t.id, subject_id=slot.subject_id).first()
                            if is_qualified:
                                valid_slots.append(slot)
                                break # Move to the next slot
                    
                    if max_s:
                        valid_slots = valid_slots[:max_s]

                    if not valid_slots:
                        return {"reply": "⚠️ None of the selected teachers are qualified for the available subjects."}

                    teacher_dict = {t.id: t for t in all_teachers}
                    teacher_workload = {t.id: 0.0 for t in all_teachers}
                    all_possible = []

                    for slot in valid_slots:
                        subject = db.query(Subject).filter(Subject.id == slot.subject_id).first()
                        for t in all_teachers:
                            is_qualified = db.query(TeacherSubject).filter_by(teacher_id=t.id, subject_id=slot.subject_id).first()
                            if not is_qualified: continue
                            if subject.is_lab and not t.is_lab_engineer: continue
                            if not subject.is_lab and t.is_lab_engineer: continue
                            
                            score = 30
                            exact = db.query(TeacherExperience).filter_by(teacher_id=t.id, subject_id=slot.subject_id, program_id=slot.program_id, semester=slot.semester).first()
                            if exact: score += min(exact.times_taught * 20, 40)
                            else:
                                prog_exp = db.query(TeacherExperience).filter_by(teacher_id=t.id, program_id=slot.program_id).first()
                                if prog_exp: score += 15
                            score += 15
                            all_possible.append({"slot_id": slot.id, "teacher_id": t.id, "score": score, "credits": float(subject.credit_hours)})

                    all_possible.sort(key=lambda x: x["score"], reverse=True)
                    assigned = set()
                    for a in all_possible:
                        if a["slot_id"] in assigned: continue
                        if teacher_workload[a["teacher_id"]] + a["credits"] > float(teacher_dict[a["teacher_id"]].max_workload): continue
                        
                        db.add(Allocation(program_subject_id=a["slot_id"], teacher_id=a["teacher_id"], score=a["score"], status="proposed", reason="Auto-allocated"))
                        assigned.add(a["slot_id"])
                        teacher_workload[a["teacher_id"]] += a["credits"]
                    
                    db.commit()
                    return {"reply": f"✅ Custom Allocation complete! {len(assigned)} slots filled. Go to the 'Custom Allocation' tab to view it!"}

            except Exception as e:
                db.rollback()
                return {"reply": f"❌ Database Error: {str(e)}"}
            finally:
                db.close()
class TimeSlot(Base):
    __tablename__ = "time_slots"
    id         = Column(Integer, primary_key=True, index=True)
    day        = Column(String(10), nullable=False)   # 'Monday' ... 'Friday'
    start_time = Column(String(10), nullable=False)   # '09:00'
    end_time   = Column(String(10), nullable=False)   # '10:00'
    period_no  = Column(Integer, nullable=False)      # 1, 2, 3, 4


class Room(Base):
    __tablename__ = "rooms"
    id         = Column(Integer, primary_key=True, index=True)
    block      = Column(String(5), nullable=False)     # 'A', 'F', 'J', 'P'
    floor      = Column(String(10), nullable=False)    # 'Ground', '1', '2', '3'
    room_code  = Column(String(20), nullable=False, unique=True)  # 'A-G-01'
    capacity   = Column(Integer, default=40)


class TimetableEntry(Base):
    __tablename__ = "timetable_entries"
    id                 = Column(Integer, primary_key=True, index=True)
    program_subject_id = Column(Integer, ForeignKey("program_subjects.id", ondelete="CASCADE"), nullable=False)
    teacher_id         = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False)
    room_id            = Column(Integer, ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)
    time_slot_id       = Column(Integer, ForeignKey("time_slots.id", ondelete="CASCADE"), nullable=False)
    session_number     = Column(Integer, default=1)   # session 1 of 2, etc.
    is_lab_block       = Column(Boolean, default=False)  # true if this is part of a 2-hour lab

    # ============ TIMETABLE ENGINE ============

@app.post("/generate-timetable")
def generate_timetable(db: Session = Depends(get_db)):
    # 1. Clear old timetable
    db.query(TimetableEntry).delete()
    db.commit()

    # 2. Get all data
    allocations = db.query(Allocation).all()
    if not allocations:
        raise HTTPException(status_code=400, detail="No teacher allocations found. Generate allocations first.")

    all_slots = db.query(TimeSlot).order_by(TimeSlot.day, TimeSlot.period_no).all()
    all_rooms = db.query(Room).all()

    # Track conflicts
    teacher_busy = set()   # (teacher_id, time_slot_id)
    room_busy = set()      # (room_id, time_slot_id)
    section_busy = set()   # (program_subject_id, time_slot_id)
    
    # Track sessions needed per allocation
    # Theory = 2 sessions/week, Lab = 1 session/week (which takes 2 consecutive periods)
    sessions_needed = {}   
    for a in allocations:
        ps = db.query(ProgramSubject).filter(ProgramSubject.id == a.program_subject_id).first()
        subject = db.query(Subject).filter(Subject.id == ps.subject_id).first()
        sessions_needed[a.id] = {
            "theory": 2 if not subject.is_lab else 0,
            "lab": 1 if subject.is_lab else 0,
            "done_theory": 0,
            "done_lab": 0,
            "subject": subject,
            "ps": ps
        }

    total_assigned = 0

    # 3. Run the scheduling loop
    for slot in all_slots:
        # Find what we can schedule in this time slot
        for alloc in allocations:
            info = sessions_needed[alloc.id]
            is_lab = info["subject"].is_lab
            
            # Check if we still need sessions for this allocation
            if is_lab and info["done_lab"] >= 1: continue
            if not is_lab and info["done_theory"] >= 2: continue

            # Check Teacher conflict
            if (alloc.teacher_id, slot.id) in teacher_busy: continue
            # Check Section conflict
            if (alloc.program_subject_id, slot.id) in section_busy: continue

            # Find a free room
            free_room = None
            for room in all_rooms:
                if (room.id, slot.id) not in room_busy:
                    free_room = room
                    break
            
            if not free_room: continue # No rooms left this hour

            # Assign it!
            entry = TimetableEntry(
                program_subject_id=alloc.program_subject_id,
                teacher_id=alloc.teacher_id,
                room_id=free_room.id,
                time_slot_id=slot.id,
                session_number=info["done_theory"] + info["done_lab"] + 1,
                is_lab_block=is_lab
            )
            db.add(entry)
            
            # Mark as busy
            teacher_busy.add((alloc.teacher_id, slot.id))
            section_busy.add((alloc.program_subject_id, slot.id))
            room_busy.add((free_room.id, slot.id))
            
            # Increment counts
            if is_lab:
                info["done_lab"] += 1
            else:
                info["done_theory"] += 1
            total_assigned += 1

    db.commit()
    return {"message": f"Timetable generated! {total_assigned} classes scheduled."}

@app.get("/timetable")
def get_timetable(db: Session = Depends(get_db)):
    results = db.query(TimetableEntry, TimeSlot, Room, Teacher, ProgramSubject, Subject, Program).join(
        TimeSlot, TimetableEntry.time_slot_id == TimeSlot.id
    ).join(
        Room, TimetableEntry.room_id == Room.id
    ).join(
        Teacher, TimetableEntry.teacher_id == Teacher.id
    ).join(
        ProgramSubject, TimetableEntry.program_subject_id == ProgramSubject.id
    ).join(
        Subject, ProgramSubject.subject_id == Subject.id
    ).join(
        Program, ProgramSubject.program_id == Program.id
    ).order_by(TimeSlot.day, TimeSlot.period_no).all()

    output = []
    for entry, slot, room, teacher, ps, subject, program in results:
        output.append({
            "id": entry.id,
            "program": program.code,
            "semester": ps.semester,
            "section": ps.section,
            "subject": subject.name,
            "teacher": teacher.name,
            "room": room.room_code,
            "day": slot.day,
            "period": slot.period_no,
            "time": f"{slot.start_time} - {slot.end_time}"
        })
    return output