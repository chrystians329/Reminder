import React, { useState } from 'react';
import { 
  CheckSquare, 
  Plus,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { TodoItem, TodoDifficulty, AllDayOfWeek } from '../types';
import { formatDateKey, getDayName, formatFullIndonesianDate, addDays } from '../utils/dateUtils';
import { TodoItemRow } from './TodoItemRow';

interface TodosViewProps {
  todos: TodoItem[];
  onOpenAddTodo: () => void;
  onOpenEditTodo: (todo: TodoItem) => void;
  onToggleTodo: (id: string, dateKey: string) => void;
  onDeleteTodo: (id: string) => void;
}

export const TodosView: React.FC<TodosViewProps> = ({
  todos,
  onOpenAddTodo,
  onOpenEditTodo,
  onToggleTodo,
  onDeleteTodo
}) => {
  const todayKey = formatDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [activeFilter, setActiveFilter] = useState<'selected_day' | 'all'>('selected_day');
  const [difficultyFilter, setDifficultyFilter] = useState<'semua' | TodoDifficulty>('semua');

  const selectedDayName = getDayName(selectedDate) as AllDayOfWeek;

  // Filter todos active for selected date
  const isTodoActiveOnDate = (todo: TodoItem, dateKey: string, dayName: AllDayOfWeek): boolean => {
    if (todo.repeatType === 'daily') return true;
    if (todo.repeatType === 'specific_days' && todo.repeatDays) {
      return todo.repeatDays.includes(dayName);
    }
    if (todo.repeatType === 'once') {
      return todo.targetDate === dateKey;
    }
    return false;
  };

  const difficultyRank: Record<TodoDifficulty, number> = { sulit: 1, sedang: 2, mudah: 3 };
  const sortByDifficulty = (list: TodoItem[]) =>
    [...list].sort((a, b) => {
      const rankA = difficultyRank[a.difficulty || 'sedang'];
      const rankB = difficultyRank[b.difficulty || 'sedang'];
      if (rankA !== rankB) return rankA - rankB;
      return (a.time || '23:59').localeCompare(b.time || '23:59');
    });

  const activeTodosOnSelectedDate = sortByDifficulty(
    todos.filter(t => isTodoActiveOnDate(t, selectedDate, selectedDayName))
  );

  const displayedDailyTodos = activeTodosOnSelectedDate.filter(t =>
    difficultyFilter === 'semua' ? true : (t.difficulty || 'sedang') === difficultyFilter
  );

  const displayedAllTodos = sortByDifficulty(todos).filter(t =>
    difficultyFilter === 'semua' ? true : (t.difficulty || 'sedang') === difficultyFilter
  );

  const baseListForCounts = activeFilter === 'selected_day' ? activeTodosOnSelectedDate : todos;
  const countSulit = baseListForCounts.filter(t => (t.difficulty || 'sedang') === 'sulit').length;
  const countSedang = baseListForCounts.filter(t => (t.difficulty || 'sedang') === 'sedang').length;
  const countMudah = baseListForCounts.filter(t => (t.difficulty || 'sedang') === 'mudah').length;

  const completedCount = activeTodosOnSelectedDate.filter(t => 
    (t.completedDates || []).includes(selectedDate)
  ).length;

  const totalCount = activeTodosOnSelectedDate.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6 pb-20">
      
      {/* Level 1: Header Bar */}
      <div className="bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-800 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono font-bold tracking-widest uppercase text-mono-500">
              KEBIASAAN & RUTINITAS
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-mono-950 dark:text-mono-50">
              To-Do List Berulang
            </h1>
            <p className="text-xs text-mono-500 font-medium">
              Daftar kegiatan harian, mingguan, atau sekali yang ter-reset otomatis setiap hari baru.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={onOpenAddTodo}
              className="px-4 py-2.5 rounded-2xl bg-black text-white dark:bg-white dark:text-black font-bold text-xs sm:text-sm hover:opacity-90 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah To-Do</span>
            </button>
          </div>
        </div>

        {/* Difficulty Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-4 mt-5 border-t border-mono-200 dark:border-mono-800 pb-1">
          <button
            onClick={() => setDifficultyFilter('semua')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
              difficultyFilter === 'semua'
                ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white'
                : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-200 dark:border-mono-800 hover:border-mono-400'
            }`}
          >
            Semua Tingkat ({baseListForCounts.length})
          </button>
          {([
            { id: 'sulit', label: 'Sulit', count: countSulit },
            { id: 'sedang', label: 'Sedang', count: countSedang },
            { id: 'mudah', label: 'Mudah', count: countMudah }
          ] as const).map((item) => (
            <button
              key={item.id}
              onClick={() => setDifficultyFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 ${
                difficultyFilter === item.id
                  ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white'
                  : 'bg-transparent text-mono-700 dark:text-mono-300 border-mono-200 dark:border-mono-800 hover:border-mono-400'
              }`}
            >
              <span>{item.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                difficultyFilter === item.id ? 'bg-white text-black dark:bg-black dark:text-white' : 'bg-mono-200 dark:bg-mono-800'
              }`}>
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {/* Progress Bar (for selected date) */}
        {activeFilter === 'selected_day' && totalCount > 0 && (
          <div className="mt-4 pt-4 border-t border-mono-100 dark:border-mono-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Pencapaian: {completedCount} dari {totalCount} selesai</span>
              <span className="font-mono">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-mono-100 dark:bg-mono-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-black dark:bg-white rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Level 2: View Mode Switcher & Fixed-Position Day Pagination */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Filter Toggle: Harian vs Semua */}
        <div className="inline-flex p-1 rounded-2xl bg-mono-100 dark:bg-mono-900 border border-mono-200 dark:border-mono-800 self-start">
          <button
            onClick={() => setActiveFilter('selected_day')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'selected_day'
                ? 'bg-white dark:bg-mono-800 text-black dark:text-white shadow-sm'
                : 'text-mono-600 dark:text-mono-400 hover:text-black dark:hover:text-white'
            }`}
          >
            Tampilan Harian
          </button>
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeFilter === 'all'
                ? 'bg-white dark:bg-mono-800 text-black dark:text-white shadow-sm'
                : 'text-mono-600 dark:text-mono-400 hover:text-black dark:hover:text-white'
            }`}
          >
            Semua To-Do ({todos.length})
          </button>
        </div>

        {/* Fixed-slot Day Pagination (positions never shift when clicking) */}
        {activeFilter === 'selected_day' && (
          <div className="grid grid-cols-[40px_1fr_84px_40px] sm:w-[380px] gap-1.5 items-center">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, -1))}
              className="h-9 flex items-center justify-center rounded-xl border border-mono-200 dark:border-mono-800 bg-white dark:bg-mono-900 hover:bg-mono-100 dark:hover:bg-mono-800 transition-colors"
              title="Hari Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="h-9 w-full px-2.5 rounded-xl border border-mono-200 dark:border-mono-800 text-xs font-mono font-bold bg-white dark:bg-mono-900 text-center focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className={`h-9 px-2 rounded-xl text-xs font-bold transition-colors border ${
                selectedDate === todayKey
                  ? 'bg-black text-white dark:bg-white dark:text-black border-black dark:border-white'
                  : 'bg-white dark:bg-mono-900 text-mono-700 dark:text-mono-300 border-mono-200 dark:border-mono-800 hover:border-black dark:hover:border-white'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(selectedDate, 1))}
              className="h-9 flex items-center justify-center rounded-xl border border-mono-200 dark:border-mono-800 bg-white dark:bg-mono-900 hover:bg-mono-100 dark:hover:bg-mono-800 transition-colors"
              title="Hari Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Level 3: Content List */}
      {activeFilter === 'selected_day' ? (
        displayedDailyTodos.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-3xl bg-white dark:bg-mono-900 space-y-3">
            <CheckSquare className="w-8 h-8 mx-auto text-mono-400" />
            <h3 className="font-extrabold text-base">Tidak ada to-do pada filter ini</h3>
            <p className="text-xs text-mono-500 max-w-sm mx-auto">
              Tidak ada to-do list yang aktif untuk {formatFullIndonesianDate(selectedDate)}.
            </p>
            <button
              onClick={onOpenAddTodo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah To-Do</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedDailyTodos.map(todo => (
              <TodoItemRow
                key={todo.id}
                todo={todo}
                currentDateKey={selectedDate}
                onToggle={onToggleTodo}
                onEdit={onOpenEditTodo}
                onDelete={onDeleteTodo}
              />
            ))}
          </div>
        )
      ) : (
        /* All Todos View */
        displayedAllTodos.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-mono-300 dark:border-mono-800 rounded-3xl bg-white dark:bg-mono-900 space-y-3">
            <CheckSquare className="w-8 h-8 mx-auto text-mono-400" />
            <h3 className="font-extrabold text-base">Belum Ada To-Do List</h3>
            <p className="text-xs text-mono-500 max-w-sm mx-auto">
              Buat kegiatan rutin seperti olahraga, ibadah, membaca buku, atau kebiasaan produktif lainnya.
            </p>
            <button
              onClick={onOpenAddTodo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat To-Do Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedAllTodos.map(todo => (
              <TodoItemRow
                key={todo.id}
                todo={todo}
                currentDateKey={todayKey}
                onToggle={onToggleTodo}
                onEdit={onOpenEditTodo}
                onDelete={onDeleteTodo}
              />
            ))}
          </div>
        )
      )}

    </div>
  );
};
