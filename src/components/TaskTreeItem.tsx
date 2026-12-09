import React, { useState } from 'react';
import { 
  ChevronRight, 
  ChevronDown, 
  Plus, 
  Trash2, 
  Check,
  Edit2,
  CalendarClock
} from 'lucide-react';
import { TaskItem, SubTaskItem } from '../types';
import { 
  formatRelativeDate, 
  isTaskOverdue, 
  formatCompletedTimestamp, 
  formatDateKey, 
  addDays 
} from '../utils/dateUtils';

export function getSubTaskStats(items?: SubTaskItem[]): { total: number; completed: number } {
  if (!items || items.length === 0) return { total: 0, completed: 0 };
  let total = 0;
  let completed = 0;
  for (const item of items) {
    total += 1;
    if (item.completed) completed += 1;
    if (item.subTasks && item.subTasks.length > 0) {
      const childStats = getSubTaskStats(item.subTasks);
      total += childStats.total;
      completed += childStats.completed;
    }
  }
  return { total, completed };
}

export function toggleSubTaskRecursive(items: SubTaskItem[], targetId: string): SubTaskItem[] {
  return items.map(item => {
    if (item.id === targetId) {
      return { ...item, completed: !item.completed };
    }
    if (item.subTasks && item.subTasks.length > 0) {
      return { ...item, subTasks: toggleSubTaskRecursive(item.subTasks, targetId) };
    }
    return item;
  });
}

export function addSubTaskRecursive(items: SubTaskItem[], parentId: string, newItem: SubTaskItem): SubTaskItem[] {
  return items.map(item => {
    if (item.id === parentId) {
      return {
        ...item,
        subTasks: [...(item.subTasks || []), newItem]
      };
    }
    if (item.subTasks && item.subTasks.length > 0) {
      return {
        ...item,
        subTasks: addSubTaskRecursive(item.subTasks, parentId, newItem)
      };
    }
    return item;
  });
}

export function deleteSubTaskRecursive(items: SubTaskItem[], targetId: string): SubTaskItem[] {
  return items
    .filter(item => item.id !== targetId)
    .map(item => ({
      ...item,
      subTasks: item.subTasks ? deleteSubTaskRecursive(item.subTasks, targetId) : undefined
    }));
}

interface SubTaskNodeProps {
  subTask: SubTaskItem;
  level: number;
  onToggle: (id: string) => void;
  onAddChild: (parentId: string, title: string) => void;
  onDelete: (id: string) => void;
  readOnly?: boolean;
}

const SubTaskNode: React.FC<SubTaskNodeProps> = ({
  subTask,
  level,
  onToggle,
  onAddChild,
  onDelete,
  readOnly = false
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [newChildTitle, setNewChildTitle] = useState('');

  const hasChildren = subTask.subTasks && subTask.subTasks.length > 0;
  const childStats = getSubTaskStats(subTask.subTasks);

  const handleCreateChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildTitle.trim()) return;
    onAddChild(subTask.id, newChildTitle.trim());
    setNewChildTitle('');
    setIsAddingChild(false);
    setIsExpanded(true);
  };

  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex items-center gap-1.5 group/sub py-0.5">
        {/* Expand / Collapse Button or Spacer */}
        {hasChildren ? (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 -ml-1 text-mono-400 hover:text-black dark:hover:text-white rounded transition-colors"
            title={isExpanded ? "Tutup Poin" : "Buka Poin"}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <span className="w-3.5 h-3.5 flex items-center justify-center text-mono-400 text-[10px]">
            •
          </span>
        )}

        {/* Checkbox */}
        <button
          type="button"
          onClick={() => onToggle(subTask.id)}
          className={`w-4 h-4 rounded border flex items-center justify-center transition-all shrink-0 ${
            subTask.completed
              ? 'bg-black border-black text-white dark:bg-white dark:border-white dark:text-black'
              : 'border-mono-400 dark:border-mono-600 hover:border-black dark:hover:border-white bg-transparent'
          }`}
        >
          {subTask.completed && <Check className="w-3 h-3 stroke-[3]" />}
        </button>

        {/* Title */}
        <span
          onClick={() => onToggle(subTask.id)}
          className={`cursor-pointer select-none flex-1 font-medium transition-all ${
            subTask.completed
              ? 'line-through text-mono-400 dark:text-mono-600'
              : 'text-mono-800 dark:text-mono-200 hover:text-black dark:hover:text-white'
          }`}
        >
          {subTask.title}
        </span>

        {/* Collapsed Badge if any */}
        {!isExpanded && hasChildren && (
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-mono-200 dark:bg-mono-800 text-mono-600 dark:text-mono-400 font-bold">
            {childStats.completed}/{childStats.total}
          </span>
        )}

        {/* Actions: Add Sub-Point & Delete (hidden in readOnly mode) */}
        {!readOnly && (
          <div className="opacity-0 group-hover/sub:opacity-100 flex items-center gap-1 transition-opacity">
            <button
              type="button"
              onClick={() => setIsAddingChild(true)}
              className="px-1.5 py-0.5 rounded text-[10px] font-bold text-mono-500 hover:text-black dark:hover:text-white hover:bg-mono-200 dark:hover:bg-mono-800 transition-colors"
              title="Tambah Sub-Poin"
            >
              + Poin
            </button>
            <button
              type="button"
              onClick={() => onDelete(subTask.id)}
              className="p-1 rounded text-mono-400 hover:text-black dark:hover:text-white hover:bg-mono-200 dark:hover:bg-mono-800 transition-colors"
              title="Hapus Poin"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Inline Input to add sub-point */}
      {isAddingChild && (
        <form onSubmit={handleCreateChild} className="flex items-center gap-1.5 pl-5 pt-1">
          <input
            type="text"
            autoFocus
            placeholder="Ketik sub-poin..."
            value={newChildTitle}
            onChange={(e) => setNewChildTitle(e.target.value)}
            className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-mono-50 dark:bg-mono-950 border border-mono-300 dark:border-mono-700 text-mono-900 dark:text-mono-100 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
          />
          <button
            type="submit"
            className="px-2 py-1 text-xs font-bold rounded-lg bg-black text-white dark:bg-white dark:text-black"
          >
            Simpan
          </button>
          <button
            type="button"
            onClick={() => {
              setIsAddingChild(false);
              setNewChildTitle('');
            }}
            className="px-2 py-1 text-xs font-semibold rounded-lg text-mono-500 hover:text-black dark:hover:text-white"
          >
            Batal
          </button>
        </form>
      )}

      {/* Children list */}
      {hasChildren && isExpanded && (
        <div className="pl-4 sm:pl-5 border-l border-mono-200 dark:border-mono-800 ml-1.5 space-y-1.5 pt-1">
          {subTask.subTasks!.map(child => (
            <SubTaskNode
              key={child.id}
              subTask={child}
              level={level + 1}
              onToggle={onToggle}
              onAddChild={onAddChild}
              onDelete={onDelete}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface TaskTreeItemProps {
  task: TaskItem;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onToggleTask: (id: string) => void;
  onUpdateSubTasks: (taskId: string, subTasks: SubTaskItem[]) => void;
  onEdit?: (task: TaskItem) => void;
  onReschedule?: (id: string, dueDate: string, dueTime?: string) => void;
  onDelete?: (id: string) => void;
  readOnly?: boolean;
}

export const TaskTreeItem: React.FC<TaskTreeItemProps> = ({
  task,
  isSelected,
  onToggleSelect,
  onToggleTask,
  onUpdateSubTasks,
  onEdit,
  onReschedule,
  onDelete,
  readOnly = false
}) => {
  const [isTreeExpanded, setIsTreeExpanded] = useState(true);
  const [isAddingPoint, setIsAddingPoint] = useState(false);
  const [newPointTitle, setNewPointTitle] = useState('');
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(formatDateKey(new Date()));
  const [rescheduleTime, setRescheduleTime] = useState(task.dueTime || '');

  const overdue = task.dueDate ? isTaskOverdue(task.dueDate, task.dueTime, task.completed) : false;
  const stats = getSubTaskStats(task.subTasks);
  const hasSubTasks = task.subTasks && task.subTasks.length > 0;
  const completedLabel = task.completed && task.completedAt ? formatCompletedTimestamp(task.completedAt) : '';

  const openReschedule = () => {
    const todayStr = formatDateKey(new Date());
    setRescheduleDate(task.dueDate && task.dueDate >= todayStr ? task.dueDate : todayStr);
    setRescheduleTime(task.dueTime || '');
    setIsRescheduling(true);
  };

  const handleSaveReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleDate || !onReschedule) return;
    onReschedule(task.id, rescheduleDate, rescheduleTime || undefined);
    setIsRescheduling(false);
  };

  // Schedule deadline info
  const deadlineLabel = task.dueDate
    ? `${formatRelativeDate(task.dueDate)}${task.dueTime ? ` (${task.dueTime})` : ''}`
    : 'Tanpa deadline';

  const handleToggleSubTask = (subTaskId: string) => {
    if (!task.subTasks) return;
    const nextSubTasks = toggleSubTaskRecursive(task.subTasks, subTaskId);
    onUpdateSubTasks(task.id, nextSubTasks);
  };

  const handleAddChildSubTask = (parentId: string, title: string) => {
    if (!task.subTasks) return;
    const newItem: SubTaskItem = {
      id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      title,
      completed: false
    };
    const nextSubTasks = addSubTaskRecursive(task.subTasks, parentId, newItem);
    onUpdateSubTasks(task.id, nextSubTasks);
  };

  const handleDeleteSubTask = (subTaskId: string) => {
    if (!task.subTasks) return;
    const nextSubTasks = deleteSubTaskRecursive(task.subTasks, subTaskId);
    onUpdateSubTasks(task.id, nextSubTasks);
  };

  const handleCreateTopLevelPoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPointTitle.trim()) return;
    const newItem: SubTaskItem = {
      id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      title: newPointTitle.trim(),
      completed: false
    };
    const current = task.subTasks || [];
    onUpdateSubTasks(task.id, [...current, newItem]);
    setNewPointTitle('');
    setIsAddingPoint(false);
    setIsTreeExpanded(true);
  };

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        task.completed
          ? 'bg-mono-50/80 dark:bg-mono-900/40 border-mono-200 dark:border-mono-800/80'
          : overdue
          ? 'bg-white dark:bg-mono-900 border-mono-300 dark:border-mono-700 border-l-4 border-l-black dark:border-l-white shadow-sm'
          : 'bg-white dark:bg-mono-900 border-mono-200 dark:border-mono-800 hover:border-mono-400 dark:hover:border-mono-600 shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Bulk selection checkbox (if provided) */}
        {onToggleSelect && (
          <input
            type="checkbox"
            checked={!!isSelected}
            onChange={() => onToggleSelect(task.id)}
            className="mt-1.5 w-4 h-4 rounded border-mono-300 dark:border-mono-700 accent-black cursor-pointer shrink-0"
          />
        )}

        {/* Task completion checkbox */}
        <button
          type="button"
          onClick={() => onToggleTask(task.id)}
          className={`mt-1 w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all shrink-0 ${
            task.completed
              ? 'bg-black border-black text-white dark:bg-white dark:border-white dark:text-black'
              : 'border-mono-400 dark:border-mono-600 hover:border-black dark:hover:border-white bg-transparent'
          }`}
          title={task.completed ? "Tandai Belum Selesai" : "Tandai Selesai"}
        >
          {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>

        {/* Task Content with clear 4-tier visual hierarchy */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Tier 1: Subject Kicker & Status Badge */}
          <div className="flex items-center flex-wrap gap-1.5">
            {task.subjectName && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-mono-100 dark:bg-mono-800 text-mono-700 dark:text-mono-300">
                {task.subjectName}
              </span>
            )}
            {overdue && !task.completed && (
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-black text-white dark:bg-white dark:text-black">
                Terlambat
              </span>
            )}
            {task.completed && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-mono-200 dark:bg-mono-800 text-mono-700 dark:text-mono-300">
                Selesai
              </span>
            )}
          </div>

          {/* Tier 2: Dominant Title */}
          <h3
            onClick={() => onToggleTask(task.id)}
            className={`font-extrabold text-base sm:text-[17px] leading-snug tracking-tight cursor-pointer ${
              task.completed ? 'line-through text-mono-500 dark:text-mono-500' : 'text-mono-950 dark:text-mono-50'
            }`}
          >
            {task.title}
          </h3>

          {/* Tier 3: Deadline & Completion Timestamp Metadata */}
          <div className="flex flex-col gap-1 text-xs">
            <div className="text-mono-500 dark:text-mono-400 font-medium">
              Target ~ {deadlineLabel}
            </div>
            {completedLabel && (
              <div className="text-[11px] font-mono font-semibold text-mono-700 dark:text-mono-300 bg-mono-100 dark:bg-mono-800/70 px-2.5 py-1 rounded-lg self-start border border-mono-200 dark:border-mono-700">
                Selesai pada {completedLabel}
              </div>
            )}
          </div>

          {/* Tier 4: Description (if present) */}
          {task.description && (
            <p className="text-xs text-mono-600 dark:text-mono-400 bg-mono-50 dark:bg-mono-950/70 p-2.5 rounded-xl border border-mono-100 dark:border-mono-800">
              {task.description}
            </p>
          )}

          {/* Sub-Tasks / Points Section */}
          {(hasSubTasks || !readOnly) && (
            <div className="pt-1.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-mono-500">
                <div className="flex items-center gap-1.5">
                  {hasSubTasks && (
                    <button
                      type="button"
                      onClick={() => setIsTreeExpanded(!isTreeExpanded)}
                      className="p-1 -ml-1 text-mono-600 dark:text-mono-400 hover:text-black dark:hover:text-white rounded transition-colors inline-flex items-center gap-1"
                      title={isTreeExpanded ? "Tutup Poin" : "Buka Poin"}
                    >
                      {isTreeExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                      <span className="text-[11px] font-bold">
                        {isTreeExpanded ? 'Tutup Poin' : 'Buka Poin'}
                      </span>
                    </button>
                  )}

                  {hasSubTasks && (
                    <span className="text-[11px] font-semibold text-mono-400">
                      ({stats.completed}/{stats.total} selesai)
                    </span>
                  )}
                </div>

                {/* Add Top-Level Sub-Point Button (hidden in readOnly) */}
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setIsAddingPoint(true)}
                    className="text-[11px] font-bold text-mono-700 dark:text-mono-300 hover:text-black dark:hover:text-white inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-mono-100 dark:hover:bg-mono-800 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Poin</span>
                  </button>
                )}
              </div>

              {/* Input to add top-level sub-point */}
              {!readOnly && isAddingPoint && (
                <form onSubmit={handleCreateTopLevelPoint} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    autoFocus
                    placeholder="Ketik poin tugas..."
                    value={newPointTitle}
                    onChange={(e) => setNewPointTitle(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-mono-50 dark:bg-mono-950 border border-mono-300 dark:border-mono-700 text-mono-900 dark:text-mono-100 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-bold rounded-xl bg-black text-white dark:bg-white dark:text-black"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingPoint(false);
                      setNewPointTitle('');
                    }}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-xl text-mono-500 hover:text-black dark:hover:text-white"
                  >
                    Batal
                  </button>
                </form>
              )}

              {/* Render subtasks tree */}
              {hasSubTasks && isTreeExpanded && (
                <div className="space-y-1.5 pt-1 pl-1">
                  {task.subTasks!.map(sub => (
                    <SubTaskNode
                      key={sub.id}
                      subTask={sub}
                      level={0}
                      onToggle={handleToggleSubTask}
                      onAddChild={handleAddChildSubTask}
                      onDelete={handleDeleteSubTask}
                      readOnly={readOnly}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Overdue explicit actions: Reschedule & Delete (hidden in readOnly) */}
          {!readOnly && overdue && !task.completed && (
            <div className="pt-2.5 mt-2 border-t border-mono-100 dark:border-mono-800 space-y-2.5">
              {!isRescheduling ? (
                <div className="flex flex-wrap items-center gap-2">
                  {onReschedule ? (
                    <button
                      type="button"
                      onClick={openReschedule}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-all"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Ubah Jadwal</span>
                    </button>
                  ) : onEdit ? (
                    <button
                      type="button"
                      onClick={() => onEdit(task)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-all"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      <span>Ubah Jadwal</span>
                    </button>
                  ) : null}

                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus tugas terlewat "${task.title}"?`)) {
                          onDelete(task.id);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-mono-300 dark:border-mono-700 text-xs font-bold text-mono-700 dark:text-mono-300 hover:border-black dark:hover:border-white hover:text-black dark:hover:text-white transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSaveReschedule} className="p-3 rounded-xl bg-mono-50 dark:bg-mono-950 border border-mono-200 dark:border-mono-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-mono-600 dark:text-mono-400">
                      Jadwal Pengumpulan Baru
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRescheduleDate(formatDateKey(new Date()))}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-mono-300 dark:border-mono-700 hover:border-black dark:hover:border-white"
                      >
                        Hari Ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleDate(addDays(formatDateKey(new Date()), 1))}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-mono-300 dark:border-mono-700 hover:border-black dark:hover:border-white"
                      >
                        Besok
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      required
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-700 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
                    />
                    <input
                      type="time"
                      value={rescheduleTime}
                      onChange={(e) => setRescheduleTime(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-mono-900 border border-mono-200 dark:border-mono-700 text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRescheduling(false)}
                      className="px-2.5 py-1 text-xs font-semibold text-mono-500 hover:text-black dark:hover:text-white"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-black text-white dark:bg-white dark:text-black text-xs font-bold"
                    >
                      Simpan Jadwal
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons: Edit & Delete (hidden in readOnly) */}
        {!readOnly && (onEdit || onDelete) && (
          <div className="flex items-center gap-1 self-start shrink-0">
            {onEdit && (
              <button
                onClick={() => onEdit(task)}
                className="p-1.5 rounded-lg text-mono-400 hover:text-black dark:hover:text-white hover:bg-mono-100 dark:hover:bg-mono-800 transition-colors"
                title="Edit Tugas"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(task.id)}
                className="p-1.5 rounded-lg text-mono-400 hover:text-black dark:hover:text-white hover:bg-mono-100 dark:hover:bg-mono-800 transition-colors"
                title="Hapus Tugas"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
