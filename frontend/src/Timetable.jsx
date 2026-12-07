import { useState, useEffect } from 'react';
import { Calendar, Printer, Clock, MapPin, User, Sparkles, Filter } from 'lucide-react';

const colorPalettes = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-purple-50 border-purple-200 text-purple-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-rose-50 border-rose-200 text-rose-900',
  'bg-cyan-50 border-cyan-200 text-cyan-900',
  'bg-indigo-50 border-indigo-200 text-indigo-900',
];

export default function Timetable() {
  const [data, setData] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [filterProgram, setFilterProgram] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterSection, setFilterSection] = useState('');

  const fetchTimetable = () => {
    setLoading(true);
    fetch('http://127.0.0.1:8000/timetable')
      .then(res => res.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchTimetable();
  }, []);

  const handleGenerate = () => {
    setIsGenerating(true);
    fetch('http://127.0.0.1:8000/generate-timetable', { method: 'POST' })
      .then(res => res.json())
      .then(() => {
        fetchTimetable();
        setIsGenerating(false);
      })
      .catch(() => {
        setIsGenerating(false);
        alert("Error generating timetable. Make sure allocations are generated first.");
      });
  };

  // Extract unique values for the filters
  const uniquePrograms = [...new Set(data.map(d => d.program))].sort();
  const uniqueSemesters = [...new Set(data.map(d => d.semester))].sort((a,b) => a-b);
  const uniqueSections = [...new Set(data.map(d => d.section))].sort();

  // Apply filters
  const filteredData = data.filter(d => {
    return (filterProgram === '' || d.program === filterProgram) &&
           (filterSemester === '' || d.semester.toString() === filterSemester) &&
           (filterSection === '' || d.section === filterSection);
  });

  const groupedSections = [...new Set(filteredData.map(d => `${d.program} - Sem ${d.semester} - Sec ${d.section || 'A'}`))].sort();
  
  const uniqueSubjects = [...new Set(filteredData.map(d => d.subject))];
  const subjectColors = {};
  uniqueSubjects.forEach((sub, idx) => {
    subjectColors[sub] = colorPalettes[idx % colorPalettes.length];
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [1, 2, 3, 4];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 no-print bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-xl">
              <Calendar className="text-blue-600" size={28} /> 
            </div>
            Timetable
          </h2>
          <p className="text-slate-500 mt-2 font-medium">Filter and view the weekly schedule.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button onClick={() => window.print()} className="flex-1 md:flex-none bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50 px-5 py-3 rounded-xl text-sm font-bold shadow-sm flex items-center justify-center gap-2 transition-all">
            <Printer size={18} /> Print
          </button>
          <button 
            onClick={handleGenerate} 
            disabled={isGenerating}
            className="flex-1 md:flex-none bg-slate-900 hover:bg-black disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-lg shadow-slate-900/20 flex items-center justify-center gap-2 transition-all"
          >
            <Sparkles size={18} /> {isGenerating ? 'Generating...' : 'Generate Timetable'}
          </button>
        </div>
      </div>

      {/* FILTER BAR */}
      {data.length > 0 && (
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-8 flex flex-wrap items-center gap-4 no-print">
          <div className="flex items-center gap-2 text-slate-600 font-semibold mr-2">
            <Filter size={18} /> Filters:
          </div>
          
          <select value={filterProgram} onChange={e => setFilterProgram(e.target.value)} className="border border-slate-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none">
            <option value="">All Programs</option>
            {uniquePrograms.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          <select value={filterSemester} onChange={e => setFilterSemester(e.target.value)} className="border border-slate-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none">
            <option value="">All Semesters</option>
            {uniqueSemesters.map(s => <option key={s} value={s}>Semester {s}</option>)}
          </select>

          <select value={filterSection} onChange={e => setFilterSection(e.target.value)} className="border border-slate-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none">
            <option value="">All Sections</option>
            {uniqueSections.map(s => <option key={s} value={s}>Section {s}</option>)}
          </select>

          {(filterProgram || filterSemester || filterSection) && (
            <button onClick={() => { setFilterProgram(''); setFilterSemester(''); setFilterSection(''); }} className="text-sm text-red-600 font-semibold hover:underline ml-auto">
              Clear Filters
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-slate-500 font-medium animate-pulse">Loading schedule...</div>
      ) : data.length === 0 ? (
        <div className="bg-white border-2 border-slate-200 border-dashed rounded-3xl p-16 text-center flex flex-col items-center justify-center no-print">
          <div className="bg-blue-50 p-6 rounded-full mb-6">
            <Calendar size={48} className="text-blue-500" />
          </div>
          <h3 className="text-2xl font-bold text-slate-800 mb-2">No Timetable Generated Yet</h3>
          <p className="text-slate-500 max-w-md mb-8 text-lg">Click the "Generate Timetable" button above. Ensure you have generated the teacher allocations first.</p>
        </div>
      ) : groupedSections.length === 0 ? (
        <div className="text-center py-20 text-slate-500 font-medium bg-white rounded-2xl border border-slate-200">
          No classes match your current filters.
        </div>
      ) : (
        <div className="space-y-12">
          {groupedSections.map(section => {
            const sectionClasses = filteredData.filter(d => `${d.program} - Sem ${d.semester} - Sec ${d.section || 'A'}` === section);
            return (
              <div key={section} className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden break-inside-avoid">
                
                {/* Section Header */}
                <div className="bg-slate-900 text-white px-8 py-5 flex justify-between items-center">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-2 rounded-lg">
                      <Clock size={24} className="text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold tracking-wide">{section}</h2>
                      <p className="text-slate-400 text-sm font-medium mt-0.5">Weekly Schedule • 4 Periods / Day</p>
                    </div>
                  </div>
                </div>
                
                {/* Grid */}
                <div className="overflow-x-auto p-4 md:p-6">
                  <table className="w-full border-separate border-spacing-2">
                    <thead>
                      <tr>
                        <th className="w-20 py-4 text-sm font-bold text-slate-400 uppercase tracking-wider text-center">Time</th>
                        {days.map(day => (
                          <th key={day} className="py-4 text-sm font-bold text-slate-700 uppercase tracking-wider bg-slate-50 rounded-xl">{day}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {periods.map(period => (
                        <tr key={period}>
                          <td className="py-4 text-center">
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 text-slate-700 font-extrabold text-lg">
                              P{period}
                            </div>
                          </td>
                          {days.map(day => {
                            const cls = sectionClasses.find(c => c.day === day && c.period === period);
                            return (
                              <td key={`${day}-${period}`} className="align-top h-36">
                                {cls ? (
                                  <div className={`h-full rounded-2xl border-2 p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all hover:-translate-y-1 relative group ${subjectColors[cls.subject]}`}>
                                    
                                    <div>
                                      <div className="font-extrabold text-base leading-tight mb-2 pr-6">{cls.subject}</div>
                                      <div className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
                                        <User size={14} /> {cls.teacher}
                                      </div>
                                    </div>

                                    <div className="flex justify-between items-end mt-4">
                                      <div className="flex items-center gap-1.5 text-xs font-bold bg-white/60 px-2 py-1 rounded-md">
                                        <MapPin size={12} /> {cls.room}
                                      </div>
                                      <div className="flex items-center gap-1 text-[11px] font-bold opacity-70 bg-white/40 px-1.5 py-0.5 rounded">
                                        <Clock size={10} /> {cls.time}
                                      </div>
                                    </div>

                                    {/* Lab indicator */}
                                    {cls.is_lab_block && (
                                      <div className="absolute top-3 right-3 bg-white/80 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider shadow-sm">
                                        Lab
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="h-full w-full rounded-2xl border-2 border-dashed border-slate-100 bg-slate-50/50 flex items-center justify-center hover:bg-slate-50 transition-colors">
                                    <span className="text-slate-300 font-medium text-xs">Free</span>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}