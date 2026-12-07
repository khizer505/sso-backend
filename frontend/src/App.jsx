import { useState, useEffect } from 'react';
import { Users, BookOpen, GraduationCap, History, Sparkles, Printer, ChevronRight, LayoutDashboard, Edit, Trash2, X, AlertTriangle, CheckCircle, Briefcase, Calendar } from 'lucide-react';
import { AddTeacherForm, AddProgramForm, AddSubjectForm, AddExperienceForm, AddSlotForm } from './Forms';
import ChatWidget from './ChatWidget'; 
import Timetable from './Timetable';
import CustomAllocation from './CustomAllocation';

export default function App() {
  const [isStarted, setIsStarted] = useState(false);
  const [activeTab, setActiveTab] = useState('teachers');
  const [data, setData] = useState({ programs: [], subjects: [], teachers: [], allocations: [], experience: [], slots: [], workload: [], capacityData: null  });
  const [insights, setInsights] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [editingItem, setEditingItem] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [theoryLimit, setTheoryLimit] = useState(16);
  const [labLimit, setLabLimit] = useState(16);

  const fetchAllData = () => {
    fetch('http://127.0.0.1:8000/programs').then(res => res.json()).then(d => setData(prev => ({ ...prev, programs: d })));
    fetch('http://127.0.0.1:8000/subjects').then(res => res.json()).then(d => setData(prev => ({ ...prev, subjects: d })));
    fetch('http://127.0.0.1:8000/teachers').then(res => res.json()).then(d => setData(prev => ({ ...prev, teachers: d })));
    fetch('http://127.0.0.1:8000/teacher-experience').then(res => res.json()).then(d => setData(prev => ({ ...prev, experience: d })));
    fetch('http://127.0.0.1:8000/allocations').then(res => res.json()).then(d => setData(prev => ({ ...prev, allocations: d })));
    fetch('http://127.0.0.1:8000/program-subjects').then(res => res.json()).then(d => setData(prev => ({ ...prev, slots: d })));
    fetch('http://127.0.0.1:8000/allocation-insights').then(res => res.json()).then(d => setInsights(d));
    fetch('http://127.0.0.1:8000/teacher-workload').then(res => res.json()).then(d => setData(prev => ({ ...prev, workload: d })));
    fetch(`http://127.0.0.1:8000/staffing-requirements?theory_workload=${theoryLimit}&lab_workload=${labLimit}`)
      .then(res => res.json())
      .then(d => setData(prev => ({ ...prev, capacityData: d })));
  };

  const handleRecalculate = () => {
    fetch(`http://127.0.0.1:8000/staffing-requirements?theory_workload=${theoryLimit}&lab_workload=${labLimit}`)
      .then(res => res.json())
      .then(d => setData(prev => ({ ...prev, capacityData: d })));
  };

  useEffect(() => {
    fetchAllData();
  }, [refresh]);

  const handleLaunch = () => {
    setIsStarted(true);
    fetchAllData();
  };

  const handleGenerate = () => {
    setIsGenerating(true);
    fetch('http://127.0.0.1:8000/allocate', { method: 'POST' })
      .then(res => res.json())
      .then(() => { 
        fetchAllData(); 
        setActiveTab('allocations'); 
        setIsGenerating(false); 
      })
      .catch(() => { 
        setIsGenerating(false); 
        alert("Error generating allocation"); 
      });
  };

  const handleDelete = (type, id) => {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    fetch(`http://127.0.0.1:8000/${type}/${id}`, { method: 'DELETE' })
      .then(() => setRefresh(r => r + 1))
      .catch(() => alert("Error deleting"));
  };

  // --- LANDING PAGE ---
  if (!isStarted) {
    return (
      <div className="min-h-screen bg-white relative overflow-hidden flex flex-col">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] opacity-20 bg-blue-400 blur-[120px] rounded-full pointer-events-none"></div>
        <nav className="w-full px-8 py-6 flex justify-between items-center relative z-10 border-b border-gray-100">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-xl">
            <GraduationCap size={28} /> SSO Allocator
          </div>
          <button onClick={handleLaunch} className="text-sm font-semibold text-gray-600 hover:text-blue-600 transition-colors">Sign In</button>
        </nav>
        <main className="flex-1 flex flex-col items-center justify-center text-center px-4 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-medium text-sm mb-6 border border-blue-100">
            <Sparkles size={16} /> AI-Powered Assignment Engine
          </div>
          <h1 className="text-6xl font-extrabold text-gray-900 tracking-tight max-w-4xl leading-tight mb-6">
            Intelligent Teacher Allocation for Modern Universities
          </h1>
          <p className="text-xl text-gray-500 max-w-2xl mb-10">
            Automate your SSO workflow. Enter teacher data, subject history, and let our optimization engine generate a conflict-free, balanced allocation plan in seconds.
          </p>
          <button onClick={handleLaunch} className="group bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-xl text-lg shadow-xl shadow-blue-600/20 transition-all flex items-center gap-2">
            Launch Dashboard <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </main>
      </div>
    );
  }

  // --- DASHBOARD ---
  const navItems = [
    { id: 'teachers', label: 'Teachers', icon: Users },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'programs', label: 'Programs', icon: GraduationCap },
    { id: 'slots', label: 'Slots (Curriculum)', icon: LayoutDashboard }, 
    { id: 'experience', label: 'Experience', icon: History },
    { id: 'capacity', label: 'Staffing Capacity', icon: AlertTriangle },
    { id: 'allocations', label: 'Allocations', icon: Sparkles },
    { id: 'workload', label: 'Teacher Workload', icon: Briefcase }, 
    { id: 'timetable', label: 'Timetable', icon: Calendar },
    { id: 'custom_alloc', label: 'Custom Allocation', icon: LayoutDashboard }, // <--- ADD THIS
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      
      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Edit {editingItem.type.slice(0, -1)}</h3>
              <button onClick={() => setEditingItem(null)} className="text-gray-400 hover:text-gray-800"><X size={20}/></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              fetch(`http://127.0.0.1:8000/${editingItem.type}/${editingItem.data.id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editingItem.data)
              }).then(() => { setEditingItem(null); setRefresh(r => r + 1); });
            }} className="space-y-3">
              
              {editingItem.type === 'teachers' && (
                <>
                  <input className="w-full border p-2 rounded" value={editingItem.data.name} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, name: e.target.value}})} placeholder="Name" />
                  <input className="w-full border p-2 rounded" value={editingItem.data.department} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, department: e.target.value}})} placeholder="Department" />
                  <input className="w-full border p-2 rounded" value={editingItem.data.qualification} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, qualification: e.target.value}})} placeholder="Qualification" />
                  <input type="number" className="w-full border p-2 rounded" value={editingItem.data.max_workload} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, max_workload: e.target.value}})} placeholder="Max Workload" />
                  <select className="w-full border p-2 rounded" value={editingItem.data.is_lab_engineer} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, is_lab_engineer: e.target.value === 'true'}})}>
                    <option value="false">Theory Teacher</option>
                    <option value="true">Lab Engineer</option>
                  </select>
                </>
              )}

              {editingItem.type === 'subjects' && (
                <>
                  <input className="w-full border p-2 rounded" value={editingItem.data.code} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, code: e.target.value}})} placeholder="Code" />
                  <input className="w-full border p-2 rounded" value={editingItem.data.name} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, name: e.target.value}})} placeholder="Name" />
                  <input type="number" className="w-full border p-2 rounded" value={editingItem.data.credit_hours} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, credit_hours: e.target.value}})} placeholder="Credits" />
                </>
              )}

              {editingItem.type === 'programs' && (
                <>
                  <input className="w-full border p-2 rounded" value={editingItem.data.code} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, code: e.target.value}})} placeholder="Code" />
                  <input className="w-full border p-2 rounded" value={editingItem.data.name} onChange={e => setEditingItem({...editingItem, data: {...editingItem.data, name: e.target.value}})} placeholder="Name" />
                </>
              )}

              <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded mt-4 hover:bg-blue-700 transition-colors">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col no-print">
        <div className="h-16 flex items-center px-6 border-b border-slate-100 text-blue-700 font-bold text-lg gap-2">
          <GraduationCap size={24} /> SSO System
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${activeTab === item.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
                <Icon size={18} className={activeTab === item.id ? 'text-blue-600' : 'text-slate-400'} />
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="p-4 border-t border-slate-100">
          <button onClick={() => {
            setIsStarted(false);
            setData({ programs: [], subjects: [], teachers: [], allocations: [], experience: [], slots: [], workload: [], capacityData: null });
          }} className="w-full text-center text-sm font-medium text-slate-500 hover:text-slate-800 py-2 transition-colors">
            Log out
          </button>        
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 no-print">
          <h1 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <LayoutDashboard size={20} className="text-slate-400"/> {navItems.find(n => n.id === activeTab)?.label} Management
          </h1>
        </header>

        <div className="flex-1 overflow-auto p-8 print-container">
          <div className="max-w-5xl mx-auto space-y-6">
            
            {activeTab === 'teachers' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.teachers.length} label="Total Teachers" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-800 mb-6">Add New Teacher</h2>
                  <AddTeacherForm onAdded={() => setRefresh(r => r + 1)} />
                </div>
                <DataTable 
                  headers={['Name', 'Department', 'Qualification', 'Max Workload', 'Role', 'Actions']}
                  rows={data.teachers.map(t => [
                    t.name, t.department, t.qualification, `${t.max_workload} Credits`, t.is_lab_engineer ? 'Lab Eng' : 'Theory',
                    <RowActions key={t.id} type="teachers" data={t} onEdit={setEditingItem} onDelete={handleDelete} />
                  ])}
                />
              </div>
            )}

            {activeTab === 'subjects' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.subjects.length} label="Total Subjects" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-800 mb-6">Add New Subject</h2>
                  <AddSubjectForm onAdded={() => setRefresh(r => r + 1)} />
                </div>
                <DataTable 
                  headers={['Code', 'Name', 'Credits', 'Actions']}
                  rows={data.subjects.map(s => [
                    s.code, s.name, s.credit_hours,
                    <RowActions key={s.id} type="subjects" data={s} onEdit={setEditingItem} onDelete={handleDelete} />
                  ])}
                />
              </div>
            )}

            {activeTab === 'programs' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.programs.length} label="Total Programs" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-800 mb-6">Add New Program</h2>
                  <AddProgramForm onAdded={() => setRefresh(r => r + 1)} />
                </div>
                <DataTable 
                  headers={['Code', 'Name', 'Actions']}
                  rows={data.programs.map(p => [
                    p.code, p.name,
                    <RowActions key={p.id} type="programs" data={p} onEdit={setEditingItem} onDelete={handleDelete} />
                  ])}
                />
              </div>
            )}

            {activeTab === 'slots' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.slots.length} label="Total Slots (Sections)" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <h2 className="text-lg font-semibold text-slate-800 mb-6">Add Subject to Program (Create Slot)</h2>
                  <AddSlotForm programs={data.programs} subjects={data.subjects} onAdded={() => setRefresh(r => r + 1)} />
                </div>
                <DataTable 
                  headers={['Program', 'Subject', 'Semester', 'Section', 'Actions']}
                  rows={data.slots.map(s => {
                     const prog = data.programs.find(p => p.id === s.program_id);
                     const subj = data.subjects.find(sub => sub.id === s.subject_id);
                     return [
                       prog ? prog.code : s.program_id, 
                       subj ? `${subj.name} (${subj.code})` : s.subject_id, 
                       s.semester, 
                       s.section,
                       <RowActions key={s.id} type="program-subjects" data={s} onEdit={() => {}} onDelete={handleDelete} />
                     ]
                  })}
                />
              </div>
            )}

            {activeTab === 'experience' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.experience.length} label="Total Experience Records" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
                  <h2 className="text-lg font-semibold text-slate-800 mb-2">Record Teaching Experience</h2>
                  <AddExperienceForm teachers={data.teachers} subjects={data.subjects} programs={data.programs} onAdded={() => setRefresh(r => r + 1)} />
                </div>
                <DataTable 
                  headers={['Teacher', 'Subject', 'Program', 'Semester', 'Times Taught']}
                  rows={data.experience.map(e => [e.teacher_name, e.subject_name, e.program_code, e.semester, e.times_taught])}
                />
              </div>
            )}

            {activeTab === 'capacity' && data.capacityData && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-800 mb-1">Staffing Capacity Check</h2>
                      <p className="text-slate-500">Adjust the maximum credits per teacher to see how it affects your hiring needs.</p>
                    </div>
                    <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Theory Limit (Credits)</label>
                        <input type="number" value={theoryLimit} onChange={e => setTheoryLimit(e.target.value)} className="w-24 border border-slate-300 rounded px-2 py-1 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Lab Limit (Credits)</label>
                        <input type="number" value={labLimit} onChange={e => setLabLimit(e.target.value)} className="w-24 border border-slate-300 rounded px-2 py-1 text-sm" />
                      </div>
                      <button onClick={handleRecalculate} className="mt-5 bg-slate-800 hover:bg-slate-900 text-white px-4 py-1.5 rounded text-sm font-medium transition-colors">
                        Recalculate
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className={`p-6 rounded-xl border ${data.capacityData.has_enough_theory ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        {data.capacityData.has_enough_theory ? <CheckCircle className="text-green-600" size={20}/> : <AlertTriangle className="text-red-600" size={20}/>}
                        Theory Teachers
                      </h3>
                      <ul className="space-y-3 text-sm text-slate-700">
                        <li className="flex justify-between border-b pb-2"><span>Total Theory Credits Needed:</span> <strong>{data.capacityData.theory_credits_needed}</strong></li>
                        <li className="flex justify-between border-b pb-2"><span>Minimum Required (at {theoryLimit} credits):</span> <strong>{data.capacityData.min_theory_teachers}</strong></li>
                        <li className="flex justify-between border-b pb-2"><span>Current Available:</span> <strong>{data.capacityData.current_theory_teachers}</strong></li>
                      </ul>
                      {!data.capacityData.has_enough_theory && (
                        <p className="mt-4 text-sm text-red-700 font-semibold">⚠️ You are short by {data.capacityData.min_theory_teachers - data.capacityData.current_theory_teachers} theory teachers!</p>
                      )}
                    </div>

                    <div className={`p-6 rounded-xl border ${data.capacityData.has_enough_lab ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                      <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        {data.capacityData.has_enough_lab ? <CheckCircle className="text-green-600" size={20}/> : <AlertTriangle className="text-red-600" size={20}/>}
                        Lab Engineers
                      </h3>
                      <ul className="space-y-3 text-sm text-slate-700">
                        <li className="flex justify-between border-b pb-2"><span>Total Lab Credits Needed:</span> <strong>{data.capacityData.lab_credits_needed}</strong></li>
                        <li className="flex justify-between border-b pb-2"><span>Minimum Required (at {labLimit} credits):</span> <strong>{data.capacityData.min_lab_engineers}</strong></li>
                        <li className="flex justify-between border-b pb-2"><span>Current Available:</span> <strong>{data.capacityData.current_lab_engineers}</strong></li>
                      </ul>
                      {!data.capacityData.has_enough_lab && (
                        <p className="mt-4 text-sm text-red-700 font-semibold">⚠️ You are short by {data.capacityData.min_lab_engineers - data.capacityData.current_lab_engineers} lab engineers!</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'allocations' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.allocations.filter(a => a.teacher).length} label="Assigned Slots" />

                <div className="flex justify-between items-center mb-6 no-print">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">Final Allocation Plan</h2>
                    <p className="text-sm text-slate-500">Generated securely by the AI Optimizer.</p>
                  </div>
                  <div className="flex gap-3">
                    {data.allocations.length > 0 && (
                      <button onClick={() => window.print()} className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-lg text-sm font-medium shadow-sm flex items-center gap-2 transition-colors">
                        <Printer size={16} /> Print Report
                      </button>
                    )}
                    <button 
                      onClick={handleGenerate} 
                      disabled={isGenerating}
                      className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg text-sm font-medium shadow-sm flex items-center gap-2 transition-colors"
                    >
                      <Sparkles size={16} /> {isGenerating ? 'Generating... (Please wait)' : 'Generate Plan'}
                    </button>
                  </div>
                </div>

                {insights && data.allocations.length > 0 && (
                  <div className="bg-white border-l-4 border-amber-500 rounded-r-xl shadow-sm p-5 mb-6 flex items-start gap-4 no-print">
                    <div className="bg-amber-100 p-2 rounded-full mt-1">
                      {insights.unassigned > 0 ? <AlertTriangle className="w-5 h-5 text-amber-600" /> : <CheckCircle className="w-5 h-5 text-green-600" />}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 mb-1">Allocation Insights</h3>
                      <ul className="text-sm text-slate-600 space-y-1">
                        <li><strong>{insights.assigned}</strong> out of <strong>{insights.total_slots}</strong> slots were filled.</li>
                        {insights.unassigned > 0 && (
                          <li className="text-red-600 font-medium">⚠️ <strong>{insights.unassigned}</strong> slots are unassigned. The AI could not find enough qualified teachers or capacity is full.</li>
                        )}
                        {insights.overloaded_teachers > 0 && (
                          <li className="text-amber-600 font-medium">⚠️ <strong>{insights.overloaded_teachers}</strong> teachers are at 90%+ of their maximum workload capacity.</li>
                        )}
                        {insights.unassigned === 0 && (
                          <li className="text-green-600 font-medium">✅ Perfect! All slots were successfully filled with optimal assignments.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                )}

                <div className="hidden print-only mb-8 border-b pb-4">
                  <h1 className="text-3xl font-bold text-black">Official Teacher Allocation Plan</h1>
                  <p className="text-gray-600 mt-2">Generated by SSO AI System • {new Date().toLocaleDateString()}</p>
                </div>

                {data.allocations.length === 0 ? (
                  <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-12 text-center flex flex-col items-center justify-center">
                    <div className="bg-blue-50 p-4 rounded-full mb-4">
                      <Sparkles size={32} className="text-blue-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">No Allocation Generated Yet</h3>
                    <p className="text-slate-500 max-w-sm mb-6">Click the "Generate Plan" button above to let the AI assign teachers.</p>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {[...new Set(data.allocations.map(a => a.program))].sort().map(program => (
                      <div key={program} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-800 text-white px-6 py-4">
                          <h2 className="text-xl font-bold tracking-wide">{program}</h2>
                        </div>
                        {[...new Set(data.allocations.filter(a => a.program === program).map(a => a.semester))].sort((a,b) => a-b).map(semester => (
                          <div key={semester} className="border-b border-slate-200 last:border-0">
                            <div className="bg-slate-50 px-6 py-2 border-b border-slate-200">
                              <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Semester {semester}</h3>
                            </div>
                            <table className="min-w-full divide-y divide-slate-100">
                              <thead className="bg-white">
                                <tr>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Subject</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Section</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Assigned Teacher</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase tracking-wider">Score</th>
                                </tr>
                              </thead>
                              <tbody className="bg-white divide-y divide-slate-50">
                                {data.allocations.filter(a => a.program === program && a.semester === semester).map(a => (
                                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-800">
                                      <span className="font-semibold text-slate-500 mr-2">{a.subject_code}</span>
                                      {a.subject}
                                    </td>
                                    <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-slate-600">
                                      Sec {a.section || 'A'}
                                    </td>
                                    <td className="px-6 py-3 whitespace-nowrap text-sm">
                                      {a.teacher ? (
                                        <span className="font-semibold text-blue-700">{a.teacher}</span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                          Unassigned
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-500">
                                      {a.score ? a.score : '-'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'workload' && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <RowCount count={data.workload.length} label="Teachers Assigned (Workload)" />
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-slate-800 mb-1">Teacher Workload Summary</h2>
                      <p className="text-sm text-slate-500">Detailed breakdown of every teacher's assigned subjects, programs, and sections.</p>
                    </div>
                    <div className="relative w-full md:w-72">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </div>
                      <input 
                        type="text" 
                        placeholder="Search teacher, subject, or program..." 
                        className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    {data.workload
                      .filter(t => {
                        if (!searchTerm) return true;
                        const searchLower = searchTerm.toLowerCase();
                        if (t.teacher_name.toLowerCase().includes(searchLower)) return true;
                        return t.assignments.some(a => 
                          a.subject.toLowerCase().includes(searchLower) || 
                          a.program.toLowerCase().includes(searchLower) ||
                          a.subject_code.toLowerCase().includes(searchLower)
                        );
                      })
                      .map((t, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <div className="bg-slate-50 px-6 py-4 flex justify-between items-center border-b border-slate-200">
                          <div>
                            <span className="font-bold text-slate-800 text-lg">{t.teacher_name}</span>
                            <span className={`ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${t.is_lab_engineer ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>
                              {t.is_lab_engineer ? 'Lab Engineer' : 'Theory Teacher'}
                            </span>
                          </div>
                          <div className="text-sm font-medium text-slate-600">
                            Total Workload: <span className="text-slate-900 font-bold">{t.total_credits}</span> / {t.max_workload} Credits
                          </div>
                        </div>
                        <table className="min-w-full divide-y divide-slate-100">
                          <thead className="bg-white">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Subject</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Program</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Semester</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Section</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-slate-400 uppercase">Credits</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-slate-50">
                            {t.assignments.map((a, i) => (
                              <tr key={i} className="hover:bg-slate-50">
                                <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-800">
                                  <span className="font-semibold text-slate-500 mr-2">{a.subject_code}</span> {a.subject}
                                </td>
                                <td className="px-6 py-3 whitespace-nowrap text-sm font-medium text-blue-700">{a.program}</td>
                                <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-600">Sem {a.semester}</td>
                                <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-600">Sec {a.section || 'A'}</td>
                                <td className="px-6 py-3 whitespace-nowrap text-sm text-slate-600">{a.credits}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}

                    {data.workload.filter(t => {
                        if (!searchTerm) return true;
                        const searchLower = searchTerm.toLowerCase();
                        if (t.teacher_name.toLowerCase().includes(searchLower)) return true;
                        return t.assignments.some(a => 
                          a.subject.toLowerCase().includes(searchLower) || 
                          a.program.toLowerCase().includes(searchLower)
                        );
                      }).length === 0 && (
                      <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200 border-dashed">
                        <p className="text-slate-500">No teachers found matching "{searchTerm}"</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'timetable' && (
              <Timetable />
            )}

            {activeTab === 'custom_alloc' && (
            <CustomAllocation allocations={data.allocations.filter(a => a.teacher)} />
          )}

          </div>
        </div>
      </main>
      <ChatWidget onRefresh={fetchAllData} />
    </div>
  );
}

function RowActions({ type, data, onEdit, onDelete }) {
  return (
    <div className="flex gap-2">
      <button onClick={() => onEdit({ type, data })} className="p-1 text-slate-400 hover:text-blue-600 transition-colors bg-slate-100 hover:bg-blue-50 rounded">
        <Edit size={16} />
      </button>
      <button onClick={() => onDelete(type, data.id)} className="p-1 text-slate-400 hover:text-red-600 transition-colors bg-slate-100 hover:bg-red-50 rounded">
        <Trash2 size={16} />
      </button>
    </div>
  );
}

function DataTable({ headers, rows, isPrint = false }) {
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <div className={`bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden ${isPrint ? 'mt-0 border-none shadow-none' : 'mt-6'}`}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100">
            {safeRows.length === 0 ? (
              <tr><td colSpan={headers.length} className="px-6 py-12 text-center text-slate-500">No data records found.</td></tr>
            ) : safeRows.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50 transition-colors">
                {Array.isArray(row) ? row.map((cell, j) => (
                  <td key={j} className={`px-6 py-4 whitespace-nowrap text-sm ${j === 0 ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
                    {cell !== null && cell !== undefined ? cell : '-'}
                  </td>
                )) : <td>Invalid Data</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RowCount({ count, label }) {
  return (
    <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold border border-blue-100 mb-4 no-print">
      <LayoutDashboard size={14} />
      {count} {label}
    </div>
  );
}