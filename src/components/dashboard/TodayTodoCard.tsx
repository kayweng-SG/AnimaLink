import { Link } from 'react-router-dom';
import type { DashboardTodoItem } from '@/lib/dashboard/fetchDashboardSnapshot';

type TodayTodoCardProps = {
  todos: DashboardTodoItem[];
  completionRate: number;
};

export default function TodayTodoCard({
  todos,
  completionRate,
}: TodayTodoCardProps) {
  const percent = Math.round(completionRate * 100);

  return (
    <section className="mb-4 rounded-2xl border border-orange-100 bg-white/90 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-bold text-gray-700">今日待辦</p>
        <span className="text-[10px] font-bold text-orange-600">{percent}%</span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="space-y-2 text-sm text-gray-600">
        {todos.map((todo) => (
          <li key={todo.id} className="flex items-center justify-between gap-2">
            <span className={todo.completed ? 'text-gray-400 line-through' : ''}>
              {todo.icon} {todo.label}
              {todo.completed && (
                <span className="ml-1 text-green-600 no-underline">✓</span>
              )}
            </span>
            {!todo.completed && (
              <Link
                to={todo.path}
                className="shrink-0 text-xs font-bold text-orange-600 hover:text-orange-700"
              >
                {todo.id === 'ASSESSMENT' ? '開始' : '去打卡'}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
