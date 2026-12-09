import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Circle
} from 'lucide-react';
import { 
  SchoolSchedule, 
  TaskItem, 
  OutOfSchoolEvent, 
  PriorityTier, 
  SubTaskItem, 
  TodoItem, 
  TodoDifficulty,
  AllDayOfWeek 
} from '../types';
import { 
  formatDateKey, 
  getDayName, 
  formatFullIndonesianDate, 
  addDays, 
  isSchoolDay,
  formatCompletedTimestamp
} from '../utils/dateUtils';
import { StorageService } from '../services/storage';
import { TaskTreeItem } from './TaskTreeItem';
import { TodoItemRow } from './TodoItemRow';

interface DashboardViewProps {
  schedules: SchoolSchedule[];
  tasks: TaskItem[];
  events: OutOfSchoolEvent[];
  todos?: TodoItem[];
  onToggleTask: (id: string) => void;
  onUpdateSubTasks: (taskId: string, subTasks: SubTaskItem[]) => void;
  onToggleEvent: (id: string) => void;
  onToggleTodo: (id: string, dateKey: string) => void;
  onNavigateToTab: (tab: 'schedule' | 'tasks' | 'events' | 'calendar' | 'todos') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  schedules,
  tasks,
  events,
  todos = [],
  onToggleTask,
  onUpdateSubTasks,
  onToggleEvent,
  onToggleTodo,
  onNavigateToTab
}) => {
  const todayKey = formatDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [hideCompletedTasks, setHideCompletedTasks] = useState<boolean>(true);
  const [dailyNote, setDailyNote] = useState<string>('');
  const [isNoteSaved, setIsNoteSaved] = useState<boolean>(false);

  // Load daily note when selectedDate changes
  useEffect(() => {
    setDailyNote(StorageService.getDailyNote(selectedDate));
    setIsNoteSaved(false);
  }, [selectedDate]);

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setDailyNote(val);
    StorageService.saveDailyNote(selectedDate, val);
    setIsNoteSaved(true);
    setTimeout(() => setIsNoteSaved(false), 1500);
  };

  const selectedDayName = getDayName(selectedDate);
  const isSchool = isSchoolDay(selectedDayName);

  // Filter schedules for the day of week of selectedDate (Senin - Sabtu)
  const todaySchedules = isSchool 
    ? schedules
        .filter((s) => s.day === selectedDayName)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];

  // Subject names scheduled for today (for linking tasks without explicit deadline)
  const subjectsOnSelectedDay = todaySchedules.map(s => s.subject.trim().toLowerCase());
  const scheduleIdsOnSelectedDay = new Set(todaySchedules.map(s => s.id));

  // Filter tasks based on deadline or linked subject
  const dateTasks = tasks.filter((t) => {
    if (hideCompletedTasks && t.completed) return false;

    // 1. Task has a specific dueDate
    if (t.dueDate) {
      if (selectedDate === todayKey) {
        return t.dueDate <= todayKey;
      } else {
        return t.dueDate === selectedDate;
      }
    }

    // 2. Task has NO dueDate (optional deadline feature)
    if (t.subjectName || t.scheduleId) {
      const isMatch = (t.scheduleId && scheduleIdsOnSelectedDay.has(t.scheduleId)) ||
        (t.subjectName && subjectsOnSelectedDay.includes(t.subjectName.trim().toLowerCase()));
      if (isMatch) return true;
    } else {
      if (selectedDate === todayKey) return true;
    }

    return false;
  }).sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (a.dueTime || '23:59').localeCompare(b.dueTime || '23:59');
  });

  // Filter events for selected date
  const dateEvents = events
    .filter((e) => e.date === selectedDate)
    .sort((a, b) => {
      const tierRank: Record<PriorityTier, number> = { penting: 1, sedang: 2, tidak: 3 };
      if (tierRank[a.tier] !== tierRank[b.tier]) {
        return tierRank[a.tier] - tierRank[b.tier];
      }
      return (a.time || '23:59').localeCompare(b.time || '23:59');
    });

  // Filter To-Do items active for selectedDate & sort by difficulty
  const selectedDayNameFull = getDayName(selectedDate) as AllDayOfWeek;
  const isTodoActive = (todo: TodoItem): boolean => {
    if (todo.repeatType === 'daily') return true;
    if (todo.repeatType === 'specific_days' && todo.repeatDays) {
      return todo.repeatDays.includes(selectedDayNameFull);
    }
    if (todo.repeatType === 'once') {
      return todo.targetDate === selectedDate;
    }
    return false;
  };

  const difficultyRank: Record<TodoDifficulty, number> = { sulit: 1, sedang: 2, mudah: 3 };
  const todayTodos = todos.filter(isTodoActive).sort((a, b) => {
    const rankA = difficultyRank[a.difficulty || 'sedang'];
    const rankB = difficultyRank[b.difficulty || 'sedang'];
    if (rankA !== rankB) return rankA - rankB;
    return (a.time || '23:59').localeCompare(b.time || '23:59');
  });
  const completedTodosToday = todayTodos.filter(t => (t.completedDates || []).includes(selectedDate)).length;

  // Quick stats
  const pendingTasksToday = dateTasks.filter(t => !t.completed).length;
  const importantEventsToday = dateEvents.filter(e => e.tier === 'penting' && !e.completed).length;

  // Check current ongoing subject if selected date is today
  const now = new Date();
  const currentHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  // Information banner combining adjacent texts with ~
  const bannerInfoParts = [
    isSchool ? 'Hari Sekolah' : 'Hari Libur',
    importantEventsToday > 0 ? `${importantEventsToday} Agenda Penting` : '',
    pendingTasksToday > 0 ? `${pendingTasksToday} Tugas Belum Selesai` : ''
  ].filter(Boolean);

  return (
    <div className="space-y-6 pb-20">
      
      {/* Level 1: Top Banner & Fixed-Grid Day Pagination */}
      <div className="bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
        {/* Top Day Information (only place displaying the day name) */}
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-bold tracking-widest uppercase text-mono-500 dark:text-mono-400">
            DASHBOARD ~ RINGKASAN HARIAN
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-mono-950 dark:text-mono-50">
            {formatFullIndonesianDate(selectedDate)}
          </h1>
          {bannerInfoParts.length > 0 && (
            <p className="text-xs sm:text-sm text-mono-600 dark:text-mono-400 font-medium">
              {bannerInfoParts.join(' ~ ')}
            </p>
          )}
        </div>

        {/* Fixed-position Day Pagination Bar (equal grid slots so buttons never shift) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(todayKey)}
            className={`h-9 w-full px-3 rounded-xl text-xs font-bold transition-all border ${
              selectedDate === todayKey
                ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-sm'
                : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-300 dark:border-mono-700 hover:border-mono-950 dark:hover:border-mono-100'
            }`}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(todayKey, 1))}
            className={`h-9 w-full px-3 rounded-xl text-xs font-bold transition-all border ${
              selectedDate === addDays(todayKey, 1)
                ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-sm'
                : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-300 dark:border-mono-700 hover:border-mono-950 dark:hover:border-mono-100'
            }`}
          >
            Besok
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(todayKey, 2))}
            className={`h-9 w-full px-3 rounded-xl text-xs font-bold transition-all border ${
              selectedDate === addDays(todayKey, 2)
                ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-sm'
                : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-300 dark:border-mono-700 hover:border-mono-950 dark:hover:border-mono-100'
            }`}
          >
            Lusa
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(addDays(todayKey, 7))}
            className={`h-9 w-full px-3 rounded-xl text-xs font-bold transition-all border ${
              selectedDate === addDays(todayKey, 7)
                ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-sm'
                : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-300 dark:border-mono-700 hover:border-mono-950 dark:hover:border-mono-100'
            }`}
          >
            +7 Hari
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="col-span-2 sm:col-span-1 h-9 w-full px-2.5 text-xs font-mono font-bold rounded-xl bg-mono-100 dark:bg-mono-800 border border-mono-300 dark:border-mono-700 text-mono-900 dark:text-mono-100 cursor-pointer text-center"
            title="Pilih tanggal kustom"
          />
        </div>

        {/* Quick summary metric cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 pt-4 border-t border-mono-200 dark:border-mono-800 text-center">
          <div 
            onClick={() => onNavigateToTab('schedule')}
            className="cursor-pointer p-2.5 rounded-xl hover:bg-mono-100 dark:hover:bg-mono-800/50 transition-colors"
          >
            <span className="text-xl sm:text-2xl font-black block">{todaySchedules.length}</span>
            <span className="text-[11px] sm:text-xs text-mono-500 font-medium">Jadwal</span>
          </div>
          <div 
            onClick={() => onNavigateToTab('todos')}
            className="cursor-pointer p-2.5 rounded-xl hover:bg-mono-100 dark:hover:bg-mono-800/50 transition-colors"
          >
            <span className="text-xl sm:text-2xl font-black block">{todayTodos.length}</span>
            <span className="text-[11px] sm:text-xs text-mono-500 font-medium">To-Do ({completedTodosToday} Selesai)</span>
          </div>
          <div 
            onClick={() => onNavigateToTab('tasks')}
            className="cursor-pointer p-2.5 rounded-xl hover:bg-mono-100 dark:hover:bg-mono-800/50 transition-colors"
          >
            <span className="text-xl sm:text-2xl font-black block">{pendingTasksToday}</span>
            <span className="text-[11px] sm:text-xs text-mono-500 font-medium">Tugas Aktif</span>
          </div>
          <div 
            onClick={() => onNavigateToTab('events')}
            className="cursor-pointer p-2.5 rounded-xl hover:bg-mono-100 dark:hover:bg-mono-800/50 transition-colors"
          >
            <span className="text-xl sm:text-2xl font-black block">{dateEvents.length}</span>
            <span className="text-[11px] sm:text-xs text-mono-500 font-medium">Agenda Luar</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Jadwal & To-Do (Left) + Tugas & Agenda Luar (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* LEFT COLUMN (lg:col-span-5): JADWAL & TO-DO (View + Completion only) */}
        <div className="lg:col-span-5 space-y-6">

          {/* SECTION 1: JADWAL (Read-only) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold tracking-tight">
                Jadwal
              </h2>
              {isSchool && (
                <span className="text-xs font-mono bg-mono-200 dark:bg-mono-800 text-mono-800 dark:text-mono-200 px-2 py-0.5 rounded-full font-bold">
                  {todaySchedules.length} mapel
                </span>
              )}
            </div>

            {!isSchool ? (
              <div className="p-6 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-2xl bg-mono-50/80 dark:bg-mono-900/40">
                <p className="text-xs sm:text-sm font-semibold text-mono-600 dark:text-mono-400">
                  Hari Libur
                </p>
              </div>
            ) : todaySchedules.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-2xl bg-white dark:bg-mono-900">
                <p className="text-xs font-medium text-mono-500">
                  Belum ada jadwal.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todaySchedules.map((schedule) => {
                  const isOngoing = selectedDate === todayKey && currentHM >= schedule.startTime && currentHM <= schedule.endTime;
                  const scheduleMeta = [schedule.room, schedule.teacher].filter(Boolean).join(' ~ ');

                  const subjectTasks = tasks.filter(t => 
                    !t.completed && (
                      t.scheduleId === schedule.id || 
                      (t.subjectName && t.subjectName.trim().toLowerCase() === schedule.subject.trim().toLowerCase())
                    )
                  );

                  return (
                    <div
                      key={schedule.id}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        isOngoing
                          ? 'bg-mono-100 dark:bg-mono-800 border-black dark:border-white shadow-sm ring-1 ring-black dark:ring-white'
                          : 'bg-white dark:bg-mono-900 border-mono-200 dark:border-mono-800'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold bg-mono-200 dark:bg-mono-800 text-mono-900 dark:text-mono-100 px-2 py-0.5 rounded">
                            {schedule.startTime} - {schedule.endTime}
                          </span>
                          {isOngoing && (
                            <span className="text-[10px] font-black uppercase bg-black text-white dark:bg-white dark:text-black px-1.5 py-0.2 rounded animate-pulse">
                              Sedang Berlangsung
                            </span>
                          )}
                        </div>
                        <h3 className="font-extrabold text-sm tracking-tight pt-0.5">
                          {schedule.subject}
                        </h3>
                        {scheduleMeta && (
                          <div className="text-[11px] text-mono-500 font-medium">
                            {scheduleMeta}
                          </div>
                        )}
                        {schedule.notes && (
                          <p className="text-xs font-mono text-mono-600 dark:text-mono-400 bg-mono-50 dark:bg-mono-950 p-2 rounded-lg border border-mono-200 dark:border-mono-800 mt-1">
                            {schedule.notes}
                          </p>
                        )}
                        {subjectTasks.length > 0 && (
                          <div className="pt-1 flex flex-wrap gap-1">
                            {subjectTasks.map(st => (
                              <span 
                                key={st.id}
                                className="inline-flex items-center gap-1 text-[10px] font-bold bg-mono-100 dark:bg-mono-800 text-mono-800 dark:text-mono-200 px-2 py-0.5 rounded"
                              >
                                <span>Tugas: {st.title}</span>
                                {st.subTasks && st.subTasks.length > 0 && (
                                  <span className="opacity-60">({st.subTasks.length} poin)</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* SECTION 2: TO-DO LIST (View + Toggle Completion only) */}
          <div className="space-y-3 pt-4 border-t border-mono-200 dark:border-mono-800">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold tracking-tight">
                To-Do
              </h2>
              {todayTodos.length > 0 && (
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-mono-200 dark:bg-mono-800 text-mono-800 dark:text-mono-200">
                  {completedTodosToday}/{todayTodos.length} selesai
                </span>
              )}
            </div>

            {todayTodos.length === 0 ? (
              <div className="p-5 text-center border border-dashed border-mono-200 dark:border-mono-800 rounded-2xl bg-white dark:bg-mono-900">
                <p className="text-xs text-mono-500 font-medium">
                  Tidak ada kegiatan to-do.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {todayTodos.map(todo => (
                  <TodoItemRow
                    key={todo.id}
                    todo={todo}
                    currentDateKey={selectedDate}
                    onToggle={onToggleTodo}
                    showRepeatBadge={false}
                    readOnly={true}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (lg:col-span-7): TUGAS & AGENDA LUAR (View + Completion only) */}
        <div className="lg:col-span-7 space-y-6">

          {/* SECTION 3: TUGAS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight">
                  Tugas
                </h2>
                <span className="text-xs font-mono bg-mono-200 dark:bg-mono-800 text-mono-800 dark:text-mono-200 px-2 py-0.5 rounded-full font-bold">
                  {dateTasks.filter(t => !t.completed).length} aktif
                </span>
              </div>

              {/* View Filter toggle: hide completed */}
              <button
                onClick={() => setHideCompletedTasks(!hideCompletedTasks)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                  hideCompletedTasks
                    ? 'border-mono-900 bg-black text-white dark:bg-white dark:text-black dark:border-white'
                    : 'border-mono-300 dark:border-mono-700 text-mono-600 dark:text-mono-400'
                }`}
              >
                <span className="text-[10px]">
                  {hideCompletedTasks ? "Sembunyikan Selesai" : "Tampilkan Selesai"}
                </span>
              </button>
            </div>

            {dateTasks.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-2xl bg-white dark:bg-mono-900">
                <p className="text-xs font-medium text-mono-500">
                  Tidak ada tugas untuk tanggal ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {dateTasks.map((task) => (
                  <TaskTreeItem
                    key={task.id}
                    task={task}
                    onToggleTask={onToggleTask}
                    onUpdateSubTasks={onUpdateSubTasks}
                    readOnly={true}
                  />
                ))}
              </div>
            )}
          </div>

          {/* SECTION 4: AGENDA LUAR */}
          <div className="space-y-3 pt-4 border-t border-mono-200 dark:border-mono-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-tight">
                  Agenda Luar
                </h2>
                <span className="text-xs font-mono bg-mono-200 dark:bg-mono-800 text-mono-800 dark:text-mono-200 px-2 py-0.5 rounded-full font-bold">
                  {dateEvents.length}
                </span>
              </div>
            </div>

            {dateEvents.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-2xl bg-white dark:bg-mono-900">
                <p className="text-xs font-medium text-mono-500">
                  Tidak ada agenda untuk tanggal ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {dateEvents.map((evt) => {
                  const eventMeta = [
                    evt.time ? `Pukul ${evt.time}` : '',
                    evt.location
                  ].filter(Boolean).join(' ~ ');
                  const completedLabel = evt.completed && evt.completedAt ? formatCompletedTimestamp(evt.completedAt) : '';

                  return (
                    <div
                      key={evt.id}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        evt.completed
                          ? 'bg-mono-50/80 dark:bg-mono-900/40 border-mono-200 dark:border-mono-800'
                          : evt.tier === 'penting'
                          ? 'bg-white dark:bg-mono-900 border-mono-300 dark:border-mono-700 border-l-4 border-l-black dark:border-l-white shadow-sm'
                          : 'bg-white dark:bg-mono-900 border-mono-200 dark:border-mono-800 hover:border-mono-400'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {/* Completion Checkbox */}
                        <button
                          onClick={() => onToggleEvent(evt.id)}
                          className="mt-0.5 text-mono-900 dark:text-mono-100 hover:scale-110 active:scale-95 transition-transform"
                          title={evt.completed ? "Tandai belum selesai" : "Tandai selesai"}
                        >
                          {evt.completed ? (
                            <CheckCircle2 className="w-5 h-5 fill-black dark:fill-white text-white dark:text-black" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center flex-wrap gap-2">
                            {evt.tier === 'penting' && (
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-black text-white dark:bg-white dark:text-black">
                                PENTING
                              </span>
                            )}
                            {evt.tier === 'sedang' && (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border border-black dark:border-white text-mono-900 dark:text-mono-100">
                                SEDANG
                              </span>
                            )}
                            {evt.tier === 'tidak' && (
                              <span className="text-[10px] font-normal uppercase tracking-wider px-2 py-0.5 rounded-md bg-mono-200 dark:bg-mono-800 text-mono-600 dark:text-mono-400">
                                BIASA
                              </span>
                            )}

                            {eventMeta && (
                              <span className="text-xs text-mono-500 font-medium">
                                {eventMeta}
                              </span>
                            )}
                          </div>

                          <h3 className={`text-sm font-extrabold mt-1 tracking-tight ${evt.completed ? 'line-through text-mono-500' : 'text-mono-950 dark:text-mono-50'}`}>
                            {evt.title}
                          </h3>

                          {completedLabel && (
                            <div className="text-[11px] font-mono font-semibold text-mono-700 dark:text-mono-300 bg-mono-100 dark:bg-mono-800/70 px-2 py-0.5 rounded-lg inline-block mt-1.5 border border-mono-200 dark:border-mono-700">
                              Selesai pada {completedLabel}
                            </div>
                          )}

                          {evt.description && (
                            <p className="text-xs text-mono-600 dark:text-mono-400 mt-1">
                              {evt.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* BOTTOM SECTION: CATATAN (Separated completely at the very bottom) */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-mono-500">
              CATATAN
            </div>
            <h2 className="text-base font-extrabold tracking-tight">
              Catatan Hari Ini
            </h2>
          </div>
          {isNoteSaved && (
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg bg-mono-100 dark:bg-mono-800 text-mono-600 dark:text-mono-300">
              Tersimpan
            </span>
          )}
        </div>
        <textarea
          value={dailyNote}
          onChange={handleNoteChange}
          placeholder="Tulis catatan harian, refleksi, atau hal penting hari ini..."
          rows={3}
          className="w-full text-xs sm:text-sm p-3 rounded-2xl bg-mono-50 dark:bg-mono-950 border border-mono-200 dark:border-mono-800 text-mono-900 dark:text-mono-100 placeholder-mono-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white resize-none"
        />
      </div>

    </div>
  );
};
