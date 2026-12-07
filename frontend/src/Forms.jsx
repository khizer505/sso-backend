import { useState } from 'react';

const inputStyle = "w-full border border-slate-300 rounded-lg px-4 py-2.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400";
const btnStyle = "bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-all shadow-sm flex items-center justify-center w-full sm:w-auto";

export function AddTeacherForm({ onAdded }) {
  const [form, setForm] = useState({ name: '', department: '', qualification: '', max_workload: 12, is_lab_engineer: false });
  const handleSubmit = (e) => {
    e.preventDefault();
    fetch('http://127.0.0.1:8000/teachers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      .then(() => { onAdded(); setForm({ name: '', department: '', qualification: '', max_workload: 12, is_lab_engineer: false }); });
  };
  
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 mb-2 items-end">
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
        <input required placeholder="Dr. Ahmad" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className={inputStyle} />
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Department</label>
        <input required placeholder="Computer Science" value={form.department} onChange={e => setForm({...form, department: e.target.value})} className={inputStyle} />
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Qualification</label>
        <input required placeholder="PhD, MS" value={form.qualification} onChange={e => setForm({...form, qualification: e.target.value})} className={inputStyle} />
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Max Workload</label>
        <input required type="number" placeholder="12" value={form.max_workload} onChange={e => setForm({...form, max_workload: parseFloat(e.target.value)})} className={inputStyle} />
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Role</label>
        <select value={form.is_lab_engineer} onChange={e => setForm({...form, is_lab_engineer: e.target.value === 'true'})} className={inputStyle}>
          <option value="false">Theory Teacher</option>
          <option value="true">Lab Engineer</option>
        </select>
      </div>
      <div className="md:col-span-1">
        <button type="submit" className={btnStyle}>Add Teacher</button>
      </div>
    </form>
  );
}
export function AddProgramForm({ onAdded }) {
  const [form, setForm] = useState({ code: '', name: '' });
  const handleSubmit = (e) => {
    e.preventDefault();
    fetch('http://127.0.0.1:8000/programs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      .then(() => { onAdded(); setForm({ code: '', name: '' }); });
  };
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-2">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Program Code</label>
        <input required placeholder="BSSE" value={form.code} onChange={e => setForm({...form, code: e.target.value})} className={inputStyle} />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Program Name</label>
        <input required placeholder="BS Software Engineering" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className={inputStyle} />
      </div>
      <div className="flex items-end">
        <button type="submit" className={btnStyle}>Add Program</button>
      </div>
    </form>
  );
}

export function AddSubjectForm({ onAdded }) {
  const [form, setForm] = useState({ code: '', name: '', credit_hours: 3, is_lab: false });
  const handleSubmit = (e) => {
    e.preventDefault();
    fetch('http://127.0.0.1:8000/subjects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      .then(() => { onAdded(); setForm({ code: '', name: '', credit_hours: 3, is_lab: false }); });
  };
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-2">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Subject Code</label>
        <input required placeholder="CS-101" value={form.code} onChange={e => setForm({...form, code: e.target.value})} className={inputStyle} />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Subject Name</label>
        <input required placeholder="Programming Fundamentals" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className={inputStyle} />
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Credit Hours</label>
        <input required type="number" value={form.credit_hours} onChange={e => setForm({...form, credit_hours: parseFloat(e.target.value)})} className={inputStyle} />
      </div>
      <div className="flex items-end">
        <button type="submit" className={btnStyle}>Add Subject</button>
      </div>
    </form>
  );
}

export function AddExperienceForm({ teachers, subjects, programs, onAdded }) {
  const [form, setForm] = useState({ teacher_id: '', subject_id: '', program_id: '', semester: 1, times_taught: 1 });
  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form, teacher_id: +form.teacher_id, subject_id: +form.subject_id, program_id: +form.program_id, semester: +form.semester, times_taught: +form.times_taught };
    fetch('http://127.0.0.1:8000/teacher-experience', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(() => { onAdded(); setForm({ teacher_id: '', subject_id: '', program_id: '', semester: 1, times_taught: 1 }); });
  };
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4 mb-2 items-end">
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Teacher</label>
        <select required value={form.teacher_id} onChange={e => setForm({...form, teacher_id: e.target.value})} className={inputStyle}>
          <option value="">Select...</option>
          {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
        <select required value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} className={inputStyle}>
          <option value="">Select...</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
        </select>
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Program</label>
        <select required value={form.program_id} onChange={e => setForm({...form, program_id: e.target.value})} className={inputStyle}>
          <option value="">Select...</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.code}</option>)}
        </select>
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
        <select required value={form.semester} onChange={e => setForm({...form, semester: e.target.value})} className={inputStyle}>
          {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
        </select>
      </div>
      <div className="md:col-span-1">
        <label className="block text-xs font-medium text-slate-500 mb-1">Times Taught</label>
        <input required type="number" min="1" value={form.times_taught} onChange={e => setForm({...form, times_taught: e.target.value})} className={inputStyle} />
      </div>
      <div className="md:col-span-1">
        <button type="submit" className={btnStyle}>Record</button>
      </div>
    </form>
  );
}
export function AddSlotForm({ programs, subjects, onAdded }) {
  const [form, setForm] = useState({ program_id: '', subject_id: '', semester: 1, section: 'A' });
  
  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { 
      ...form, 
      program_id: parseInt(form.program_id), 
      subject_id: parseInt(form.subject_id), 
      semester: parseInt(form.semester), 
      section: form.section
    };
    
    fetch('http://127.0.0.1:8000/program-subjects', { 
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) 
    }).then(() => { 
      onAdded(); 
      setForm({ program_id: '', subject_id: '', semester: 1, section: 'A' }); 
    });
  };
  
  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-4 mb-2 items-end">
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Program</label>
        <select required value={form.program_id} onChange={e => setForm({...form, program_id: e.target.value})} className={inputStyle}>
          <option value="">Select...</option>
          {programs.map(p => <option key={p.id} value={p.id}>{p.code}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Subject</label>
        <select required value={form.subject_id} onChange={e => setForm({...form, subject_id: e.target.value})} className={inputStyle}>
          <option value="">Select...</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
        <select required value={form.semester} onChange={e => setForm({...form, semester: e.target.value})} className={inputStyle}>
          {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-slate-500 mb-1">Section</label>
        <select required value={form.section} onChange={e => setForm({...form, section: e.target.value})} className={inputStyle}>
          {['A', 'B', 'C', 'D'].map(s => <option key={s} value={s}>Section {s}</option>)}
        </select>
      </div>
      <div>
        <button type="submit" className={btnStyle}>Add Slot</button>
      </div>
    </form>
  );
}