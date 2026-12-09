import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { TaskItem, SchoolSchedule, SubTaskItem } from '../types';
import { 
  isTaskOverdue, 
  formatDateKey, 
  CompletedTimeFilter, 
  matchesCompletedTimeFilter 
} from '../utils/dateUtils';
import { TaskTreeItem } from './TaskTreeItem';

interface TasksViewProps {
  tasks: TaskItem[];
  schedules: SchoolSchedule[];
  onToggleTask: (id: string) => void;
  onUpdateSubTasks: (taskId: string, subTasks: SubTaskItem[]) => void;
  onDeleteTask: (id: string) => void;
  onDeleteBulkTasks: (ids: string[]) => void;
  onToggleBulkTasks: (ids: string[], completed: boolean) => void;
  onOpenAddTask: (subjectName?: string) => void;
  onOpenBulkAddTask: () => void;
  onOpenEditTask: (task: TaskItem) => void;
  onRescheduleTask?: (id: string, dueDate: string, dueTime?: string) => void;
  onPurgeCompletedOrExpired: () => void;
}

const TIME_FILTER_OPTIONS: { id: CompletedTimeFilter; label: string }[] = [
  { id: 'semua', label: 'Semua Waktu' },
  { id: 'hari_ini', label: 'Hari Ini' },
  { id: '7_hari', label: '7 Hari' },
  { id: '30_hari', label: '30 Hari' },
  { id: 'bulan_ini', label: 'Bulan Ini' },
  { id: 'kustom', label: 'Pilih Tanggal' }
];

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  schedules,
  onToggleTask,
  onUpdateSubTasks,
  onDeleteTask,
  onDeleteBulkTasks,
  onToggleBulkTasks,
  onOpenAddTask,
  onOpenBulkAddTask,
  onOpenEditTask,
  onRescheduleTask,
  onPurgeCompletedOrExpired
}) => {
  const [filterTab, setFilterTab] = useState<'aktif' | 'selesai' | 'terlewat' | 'semua'>('aktif');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('semua');
  const [completedTimeFilter, setCompletedTimeFilter] = useState<CompletedTimeFilter>('semua');
  const [customCompletedDate, setCustomCompletedDate] = useState<string>(formatDateKey(new Date()));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Strictly follow schedules: only subjects that exist in the schedule appear in the filter!
  const scheduleSubjects = Array.from(
    new Set(schedules.map((s) => s.subject.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const activeSubject = (selectedSubject === 'semua' || scheduleSubjects.includes(selectedSubject)) 
    ? selectedSubject 
    : 'semua';

  // Filter tasks logic
  const filteredTasks = tasks.filter((task) => {
    const isOverdue = task.dueDate ? isTaskOverdue(task.dueDate, task.dueTime, task.completed) : false;

    // Tab filter
    if (filterTab === 'aktif' && (task.completed || isOverdue)) return false;
    if (filterTab === 'selesai') {
      if (!task.completed) return false;
      if (!matchesCompletedTimeFilter(task.completedAt, completedTimeFilter, customCompletedDate)) {
        return false;
      }
    }
    if (filterTab === 'terlewat' && (!isOverdue || task.completed)) return false;

    // Subject filter strictly follows schedule subjects
    if (activeSubject !== 'semua' && task.subjectName !== activeSubject) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description?.toLowerCase().includes(q) || false;
      const matchSub = task.subjectName?.toLowerCase().includes(q) || false;
      if (!matchTitle && !matchDesc && !matchSub) return false;
    }

    return true;
  }).sort((a, b) => {
    if (filterTab === 'selesai') {
      return (b.completedAt || b.createdAt).localeCompare(a.completedAt || a.createdAt);
    }
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
  });

  const completedCount = tasks.filter((t) => t.completed).length;
  const overdueTasks = tasks.filter((t) => t.dueDate && isTaskOverdue(t.dueDate, t.dueTime, t.completed));
  const overdueCount = overdueTasks.length;
  const activeCount = tasks.filter((t) => !t.completed && (!t.dueDate || !isTaskOverdue(t.dueDate, t.dueTime, t.completed))).length;

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === filteredTasks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTasks.map(t => t.id));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    if (confirm(`Hapus ${selectedIds.length} tugas yang dipilih?`)) {
      onDeleteBulkTasks(selectedIds);
      setSelectedIds([]);
    }
  };

  const handleMarkSelectedDone = () => {
    if (selectedIds.length === 0) return;
    onToggleBulkTasks(selectedIds, true);
    setSelectedIds([]);
  };

  const handleDeleteAllOverdue = () => {
    if (overdueTasks.length === 0) return;
    if (confirm(`Hapus semua ${overdueTasks.length} tugas yang terlewat?`)) {
      onDeleteBulkTasks(overdueTasks.map(t => t.id));
      setSelectedIds([]);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* Level 1: Header & Primary Actions */}
      <div className="bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono font-bold tracking-widest uppercase text-mono-500">
              TUGAS
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-mono-950 dark:text-mono-50">
              Daftar Tugas
            </h1>
            <p className="text-xs text-mono-500 font-medium">
              {activeCount} aktif ~ {overdueCount} terlewat ~ {completedCount} selesai
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 self-start sm:self-auto">
            {/* Bulk actions (contextual) */}
            {selectedIds.length > 0 && (
              <>
                <button
                  onClick={handleMarkSelectedDone}
                  className="px-3 py-2 rounded-xl bg-mono-200 text-mono-900 dark:bg-mono-800 dark:text-mono-100 font-bold text-xs transition-all"
                >
                  Tandai Selesai ({selectedIds.length})
                </button>
                <button
                  onClick={handleDeleteSelected}
                  className="px-3 py-2 rounded-xl border border-black dark:border-white bg-black text-white dark:bg-white dark:text-black font-bold text-xs transition-all"
                >
                  Hapus ({selectedIds.length})
                </button>
              </>
            )}

            {/* Purge button */}
            {(completedCount > 0 || overdueCount > 0) && (
              <button
                onClick={() => {
                  if (confirm('Bersihkan semua tugas yang sudah selesai dan terlewat?')) {
                    onPurgeCompletedOrExpired();
                  }
                }}
                className="px-3 py-2 rounded-xl border border-mono-200 dark:border-mono-800 hover:border-mono-400 dark:hover:border-mono-600 text-xs font-semibold text-mono-600 dark:text-mono-400 transition-all"
              >
                Bersihkan Selesai / Lewat
              </button>
            )}

            {/* Secondary action */}
            <button
              onClick={onOpenBulkAddTask}
              className="px-3.5 py-2.5 rounded-xl border border-mono-300 dark:border-mono-700 hover:border-black dark:hover:border-white font-bold text-xs transition-all"
            >
              + Massal
            </button>

            {/* Primary CTA */}
            <button
              onClick={() => onOpenAddTask()}
              className="px-4 py-2.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold text-xs sm:text-sm hover:opacity-90 active:scale-95 transition-all shadow-sm"
            >
              + Tambah Tugas
            </button>
          </div>
        </div>

        {/* Level 2: Status Tabs & Select All */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-mono-200 dark:border-mono-800">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {([
              { id: 'aktif', label: 'Aktif', count: activeCount },
              { id: 'terlewat', label: 'Terlewat', count: overdueCount },
              { id: 'selesai', label: 'Selesai', count: completedCount },
              { id: 'semua', label: 'Semua', count: tasks.length }
            ] as const).map((tab) => {
              const isActive = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setFilterTab(tab.id);
                    setSelectedIds([]);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white shadow-sm'
                      : 'bg-transparent text-mono-600 dark:text-mono-400 border-mono-200 dark:border-mono-800 hover:border-mono-400 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black'
                      : 'bg-mono-100 dark:bg-mono-800 text-mono-700 dark:text-mono-300'
                  }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            {filterTab === 'terlewat' && overdueCount > 0 && (
              <button
                onClick={handleDeleteAllOverdue}
                className="text-xs font-bold text-mono-700 dark:text-mono-300 hover:text-black dark:hover:text-white underline"
              >
                Hapus Semua Terlewat
              </button>
            )}
            {filteredTasks.length > 0 && (
              <button
                onClick={handleSelectAll}
                className="text-xs font-semibold text-mono-500 hover:text-black dark:hover:text-white"
              >
                {selectedIds.length === filteredTasks.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
              </button>
            )}
          </div>
        </div>

        {/* Level 2B: Search, Subject & Contextual Time Filter */}
        <div className="p-3 rounded-2xl bg-mono-50 dark:bg-mono-950/70 border border-mono-100 dark:border-mono-800/80 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-mono-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tugas atau kata kunci..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 text-mono-900 dark:text-mono-100 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
              />
            </div>

            <div>
              <select
                value={activeSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 text-mono-900 dark:text-mono-100 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
              >
                <option value="semua">Semua Pelajaran</option>
                {scheduleSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Time filter inside Selesai tab */}
          {filterTab === 'selesai' && (
            <div className="pt-2.5 border-t border-mono-200/70 dark:border-mono-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-mono-500 mr-1 shrink-0">
                  Waktu Selesai:
                </span>
                {TIME_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCompletedTimeFilter(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                      completedTimeFilter === opt.id
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 text-mono-600 dark:text-mono-400 hover:text-black dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {completedTimeFilter === 'kustom' && (
                <input
                  type="date"
                  value={customCompletedDate}
                  onChange={(e) => e.target.value && setCustomCompletedDate(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white self-start sm:self-auto"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contextual Notice for Terlewat tab */}
      {filterTab === 'terlewat' && filteredTasks.length > 0 && (
        <div className="px-4 py-3 rounded-2xl bg-mono-100/80 dark:bg-mono-900 border border-mono-200 dark:border-mono-800 flex items-center justify-between gap-3">
          <p className="text-xs font-medium text-mono-700 dark:text-mono-300">
            Tugas di bawah ini melewati jadwal pengumpulan. Anda dapat langsung memilih <span className="font-bold">Ubah Jadwal</span> untuk menjadwalkan ulang atau <span className="font-bold">Hapus</span>.
          </p>
        </div>
      )}

      {/* Level 3: Task List */}
      {filteredTasks.length === 0 ? (
        <div className="p-10 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-3xl bg-white dark:bg-mono-900">
          <p className="text-sm font-bold text-mono-800 dark:text-mono-200">
            {filterTab === 'selesai' && completedTimeFilter !== 'semua'
              ? 'Tidak ada tugas yang diselesaikan pada rentang waktu ini.'
              : 'Tidak ada tugas pada filter ini.'}
          </p>
          {filterTab !== 'selesai' && filterTab !== 'terlewat' && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                onClick={() => onOpenAddTask()}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-black text-white dark:bg-white dark:text-black hover:opacity-90"
              >
                + Buat Tugas
              </button>
              <span className="text-mono-400 text-xs"> ~ </span>
              <button
                onClick={onOpenBulkAddTask}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-mono-300 dark:border-mono-700"
              >
                + Tambah Massal
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <TaskTreeItem
              key={task.id}
              task={task}
              isSelected={selectedIds.includes(task.id)}
              onToggleSelect={handleToggleSelect}
              onToggleTask={onToggleTask}
              onUpdateSubTasks={onUpdateSubTasks}
              onEdit={onOpenEditTask}
              onReschedule={onRescheduleTask}
              onDelete={onDeleteTask}
            />
          ))}
        </div>
      )}

    </div>
  );
};
