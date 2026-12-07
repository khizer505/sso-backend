import { Sparkles, Clock, User, MapPin } from 'lucide-react';

const colorPalettes = [
  'bg-blue-50 border-blue-200 text-blue-900',
  'bg-emerald-50 border-emerald-200 text-emerald-900',
  'bg-purple-50 border-purple-200 text-purple-900',
  'bg-amber-50 border-amber-200 text-amber-900',
  'bg-rose-50 border-rose-200 text-rose-900',
];

export default function CustomAllocation({ allocations }) {
  
  // Group by Program + Semester + Section
  const groupedData = allocations.reduce((acc, curr) => {
    const key = `${curr.program} - Sem ${curr.semester} - Sec ${curr.section || 'A'}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(curr);
    return acc;
  }, {});

  // Color code the subjects
  const subjectColors = {};
  const uniqueSubjects = [...new Set(allocations.map(a => a.subject))];
  uniqueSubjects.forEach((sub, idx) => {
    subjectColors[sub] = colorPalettes[idx % colorPalettes.length];
  });

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = [1, 2, 3, 4];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl mx-auto py-8">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8 flex justify-between items-center no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="text-blue-600" /> Customized AI Allocation
          </h2>
          <p className="text-slate-500 mt-1">View allocated slots. Note: AI assigns specific teachers to subjects; timetabling is handled in the main Timetable tab.</p>
        </div>
      </div>

      {allocations.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 text-slate-500">
          No custom allocations generated yet. Ask the AI Chatbot to "Generate a custom allocation for [X] teachers".
        </div>
      ) : (
        <div className="space-y-12 mb-12">
          {Object.keys(groupedData).map(sectionKey => {
            
            // Since these are custom allocations and don't have time/room assigned yet, 
            // we will map them to the grid dynamically based on their index just for visual display.
            const sectionAllocs = groupedData[sectionKey];

            return (
              <div key={sectionKey} className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden break-inside-avoid">
                
                {/* Section Header */}
                <div className="bg-slate-900 text-white px-8 py-5 flex justify-between items-center rounded-3xl shadow-md mt-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-2 rounded-lg">
                      <Clock size={24} className="text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold tracking-wide">{sectionKey}</h2>
                      <p className="text-slate-400 text-sm font-medium mt-0.5">Custom Allocated Subjects</p>
                    </div>
                  </div>
                </div>
                
                {/* CSS GRID LAYOUT */}
                <div className="p-6 md:p-8 bg-slate-50/50">
                  <div className="grid grid-cols-[60px_repeat(5,1fr)] gap-4 mb-4">
                    <div className="text-center text-xs font-bold text-slate-400 uppercase tracking-wider pt-2">Time</div>
                    {days.map(day => (
                      <div key={day} className="text-center text-sm font-bold text-slate-700 uppercase tracking-wider bg-white py-2 rounded-lg border border-slate-200 shadow-sm">
                        {day}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4">
                    {periods.map((period, pIdx) => (
                      <div key={period} className="grid grid-cols-[60px_repeat(5,1fr)] gap-4">
                        <div className="flex items-center justify-center">
                          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white border border-slate-200 shadow-sm text-slate-700 font-extrabold text-lg">
                            P{period}
                          </span>
                        </div>

                        {days.map((day, dIdx) => {
                          // Calculate which allocation goes where in the grid
                          const visualIndex = (pIdx * 5) + dIdx;
                          const cls = sectionAllocs[visualIndex]; 

                          return (
                            <div key={`${day}-${period}`} className="h-36">
                              {cls ? (
                                <div className={`h-full rounded-2xl border-2 p-4 flex flex-col justify-between shadow-sm transition-all hover:-translate-y-1 ${subjectColors[cls.subject]}`}>
                                  <div>
                                    <div className="font-extrabold text-sm leading-tight mb-2 pr-6">{cls.subject}</div>
                                    <div className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
                                      <User size={14} /> {cls.teacher}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-xs font-bold bg-white/70 px-2.5 py-1 rounded-md shadow-sm w-fit">
                                    Unassigned Time
                                  </div>
                                </div>
                              ) : (
                                <div className="h-full w-full rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 flex items-center justify-center">
                                  <span className="text-slate-300 font-bold text-xs uppercase tracking-wider">Free</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}