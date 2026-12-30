import { useMemo, useState } from 'react'
import { Check, Flame, Pencil, Plus, Trash2, X } from 'lucide-react'
import GlassPanel from '../components/GlassPanel'
import SectionHeader from '../components/SectionHeader'
import ScrollReveal from '../components/ScrollReveal'
import { useOrbit } from '../store/orbit'
import { useSound } from '../store/sound'
import { useI18n, useT } from '../store/i18n'
import { useTodayKey } from '../hooks/useTodayKey'
import {
  ORBIT_ICONS,
  calcHabitStreak,
  heatmapDays,
  isChecked,
  totalCheckins,
  weeklyCompletionRate,
  weeklyCount,
  weekDateKeys,
  type Habit,
} from '../lib/orbit'
import { cn } from '../lib/utils'

const AUTO_OPTIONS = [0, 15, 25, 30, 45, 60, 90]
const TARGET_OPTIONS = [1, 2, 3, 4, 5, 6, 7]

export default function Orbit() {
  const orbit = useOrbit()
  const sound = useSound()
  const t = useT()
  const { lang } = useI18n()
  const today = useTodayKey()
  // 跨午夜后重新计算热力图 / 本周日期序列
  const days = useMemo(() => heatmapDays(), [today])
  const weekDays = useMemo(() => weekDateKeys(), [today])
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(ORBIT_ICONS[0])
  const [targetDays, setTargetDays] = useState(3)
  const [autoMinutes, setAutoMinutes] = useState(0)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editIcon, setEditIcon] = useState(ORBIT_ICONS[0])
  const [editTarget, setEditTarget] = useState(3)
  const [editAuto, setEditAuto] = useState(0)

  const todayDone = orbit.habits.filter((h) => isChecked(orbit.checkins, h.id, today)).length

  const addHabit = () => {
    if (!name.trim()) return
    orbit.addHabit({
      name,
      icon,
      targetDaysPerWeek: targetDays,
      autoFocusMinutes: autoMinutes,
    })
    setName('')
    setIcon(ORBIT_ICONS[0])
    setTargetDays(3)
    setAutoMinutes(0)
    sound.play('click')
  }

  const beginEdit = (h: Habit) => {
    setEditingId(h.id)
    setEditName(h.name)
    setEditIcon(h.icon)
    setEditTarget(h.targetDaysPerWeek)
    setEditAuto(h.autoFocusMinutes)
  }

  const saveEdit = (id: string) => {
    if (!editName.trim()) return
    orbit.updateHabit(id, {
      name: editName,
      icon: editIcon,
      targetDaysPerWeek: editTarget,
      autoFocusMinutes: editAuto,
    })
    setEditingId(null)
    sound.play('success')
  }

  const weekdayLabel = (dayKey: string) => {
    try {
      return new Date(`${dayKey}T12:00:00`).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
        weekday: 'narrow',
      })
    } catch {
      return ''
    }
  }

  return (
    <section id="orbit" className="px-6 py-24 md:px-12 md:py-32">
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="08 / ORBIT"
          en="ORBIT · HABITS"
          title={t('orbit.title')}
          desc={t('orbit.desc')}
        />
        <ScrollReveal delay={0.05}>
          <GlassPanel index="// ORBIT_CORE" label="HABITS">
            <div className="p-6 md:p-8">
              {/* 概览 */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                  <div className="mono-label">{t('orbit.habits')}</div>
                  <div className="mt-1 font-mono text-2xl accent-text">{orbit.habits.length}</div>
                </div>
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                  <div className="mono-label">{t('orbit.todayDone')}</div>
                  <div className="mt-1 font-mono text-2xl accent-text">
                    {todayDone}<span className="text-xs"> / {orbit.habits.length}</span>
                  </div>
                </div>
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 md:col-span-2">
                  <div className="mono-label">{t('orbit.autoFocusNote')}</div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {t('orbit.autoFocusHint')}
                  </p>
                </div>
              </div>

              {/* 新建习惯 */}
              <div className="mt-5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mono-label mr-1 shrink-0">{t('orbit.icon')}</span>
                  {ORBIT_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setIcon(emoji)}
                      aria-label={`${t('orbit.icon')} ${emoji}`}
                      aria-pressed={icon === emoji}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg border text-base transition',
                        icon === emoji
                          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                          : 'border-white/8 hover:border-white/20',
                      )}
                      data-cursor="hover"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addHabit()
                    }}
                    maxLength={32}
                    placeholder={t('orbit.namePlaceholder')}
                    aria-label={t('orbit.namePlaceholder')}
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--accent-line)]"
                    data-cursor="hover"
                  />
                  <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 px-3 text-[11px] text-[var(--text-muted)]">
                    {t('orbit.weeklyGoal')}
                    <select
                      value={targetDays}
                      onChange={(e) => setTargetDays(parseInt(e.target.value, 10))}
                      aria-label={t('orbit.weeklyGoal')}
                      className="bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none"
                    >
                      {TARGET_OPTIONS.map((d) => (
                        <option key={d} value={d} className="bg-[var(--ink-900)]">
                          {d} {t('orbit.daysUnit')}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/10 px-3 text-[11px] text-[var(--text-muted)]">
                    {t('orbit.autoFocus')}
                    <select
                      value={autoMinutes}
                      onChange={(e) => setAutoMinutes(parseInt(e.target.value, 10))}
                      aria-label={t('orbit.autoFocus')}
                      className="bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none"
                    >
                      {AUTO_OPTIONS.map((m) => (
                        <option key={m} value={m} className="bg-[var(--ink-900)]">
                          {m === 0 ? t('orbit.autoOff') : `${m}m`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    onClick={addHabit}
                    disabled={!name.trim()}
                    className="btn btn-primary min-h-[44px] !px-5 disabled:opacity-40"
                    data-cursor="hover"
                  >
                    <Plus size={15} /> {t('orbit.add')}
                  </button>
                </div>
              </div>

              {/* 习惯列表 */}
              {orbit.habits.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-white/8 px-4 py-10 text-center text-xs text-[var(--text-muted)]">
                  {t('orbit.empty')}
                </p>
              ) : (
                <div className="mt-5 flex flex-col gap-3">
                  {orbit.habits.map((habit) => {
                    const checked = isChecked(orbit.checkins, habit.id, today)
                    const streak = calcHabitStreak(habit.id, orbit.checkins)
                    const week = weeklyCount(habit.id, orbit.checkins)
                    const rate = weeklyCompletionRate(habit.id, habit.targetDaysPerWeek, orbit.checkins)
                    const total = totalCheckins(habit.id, orbit.checkins)
                    const editing = editingId === habit.id
                    return (
                      <div
                        key={habit.id}
                        className="rounded-xl border border-white/8 bg-white/[0.02] p-4"
                      >
                        {editing ? (
                          <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {ORBIT_ICONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  onClick={() => setEditIcon(emoji)}
                                  aria-label={`${t('orbit.icon')} ${emoji}`}
                                  aria-pressed={editIcon === emoji}
                                  className={cn(
                                    'flex h-9 w-9 items-center justify-center rounded-lg border text-base transition',
                                    editIcon === emoji
                                      ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
                                      : 'border-white/8 hover:border-white/20',
                                  )}
                                  data-cursor="hover"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                            <div className="flex flex-col gap-2 md:flex-row md:items-center">
                              <input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveEdit(habit.id)
                                  if (e.key === 'Escape') setEditingId(null)
                                }}
                                aria-label={t('orbit.edit')}
                                className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-line)]"
                                autoFocus
                              />
                              <select
                                value={editTarget}
                                onChange={(e) => setEditTarget(parseInt(e.target.value, 10))}
                                aria-label={t('orbit.weeklyGoal')}
                                className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none"
                              >
                                {TARGET_OPTIONS.map((d) => (
                                  <option key={d} value={d}>{d} {t('orbit.daysUnit')}</option>
                                ))}
                              </select>
                              <select
                                value={editAuto}
                                onChange={(e) => setEditAuto(parseInt(e.target.value, 10))}
                                aria-label={t('orbit.autoFocus')}
                                className="min-h-[44px] rounded-lg border border-white/10 bg-[var(--ink-900)] px-3 text-xs text-[var(--text-primary)] outline-none"
                              >
                                {AUTO_OPTIONS.map((m) => (
                                  <option key={m} value={m}>
                                    {m === 0 ? t('orbit.autoOff') : `${m}m`}
                                  </option>
                                ))}
                              </select>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => saveEdit(habit.id)}
                                  disabled={!editName.trim()}
                                  className="btn btn-primary min-h-[44px] !px-4"
                                  data-cursor="hover"
                                >
                                  {t('orbit.save')}
                                </button>
                                <button
                                  onClick={() => setEditingId(null)}
                                  className="btn min-h-[44px] !px-4"
                                  data-cursor="hover"
                                >
                                  {t('orbit.cancel')}
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-lg">
                                {habit.icon}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm text-[var(--text-primary)]">{habit.name}</div>
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--text-muted)]">
                                  <span className="flex items-center gap-1 text-[var(--signal-amber)]">
                                    <Flame size={10} /> {t('orbit.streak')} {streak}d
                                  </span>
                                  <span>
                                    {t('orbit.weekProgress')} {week}/{habit.targetDaysPerWeek} {t('orbit.daysUnit')} · {rate}%
                                  </span>
                                  <span>{t('orbit.total')} {total}</span>
                                  {habit.autoFocusMinutes > 0 && (
                                    <span className="rounded border border-[var(--accent-line)] px-1.5 py-0.5 accent-text">
                                      {t('orbit.autoBadge')} {habit.autoFocusMinutes}m
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  orbit.toggleCheckin(habit.id)
                                  sound.play('toggle')
                                }}
                                aria-pressed={checked}
                                className={cn(
                                  'flex min-h-[44px] items-center gap-2 rounded-xl border px-4 font-mono text-xs transition active:scale-95 touch:scale-95',
                                  checked
                                    ? 'border-[var(--accent-line)] bg-[var(--accent)] text-[var(--ink-950)]'
                                    : 'border-white/15 text-[var(--text-primary)] hover:border-[var(--accent-line)] hover:accent-text',
                                )}
                                data-cursor="hover"
                              >
                                {checked ? <Check size={14} /> : <Plus size={14} />}
                                {checked ? t('orbit.checked') : t('orbit.checkin')}
                              </button>
                              <button
                                onClick={() => beginEdit(habit)}
                                aria-label={t('orbit.edit')}
                                title={t('orbit.edit')}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--accent-line)] hover:accent-text"
                                data-cursor="hover"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                onClick={() => {
                                  if (!window.confirm(t('orbit.deleteConfirm'))) return
                                  orbit.removeHabit(habit.id)
                                  sound.play('close')
                                }}
                                aria-label={t('orbit.delete')}
                                title={t('orbit.delete')}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[var(--text-muted)] transition hover:border-[var(--signal-red)] hover:text-[var(--signal-red)]"
                                data-cursor="hover"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>

                            {/* 本周 7 天 */}
                            <div className="mt-4 flex flex-wrap items-center gap-1.5">
                              <span className="mono-label mr-1">{t('orbit.thisWeek')}</span>
                              {weekDays.map((day) => {
                                const dayChecked = isChecked(orbit.checkins, habit.id, day)
                                return (
                                  <span
                                    key={day}
                                    title={day}
                                    className={cn(
                                      'flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[9px]',
                                      dayChecked
                                        ? 'border-[var(--accent-line)] bg-[var(--accent)] text-[var(--ink-950)]'
                                        : 'border-white/8 text-[var(--text-muted)]',
                                      day === today && 'ring-1 ring-[var(--accent-line)] ring-offset-1 ring-offset-transparent',
                                    )}
                                  >
                                    {weekdayLabel(day)}
                                  </span>
                                )
                              })}
                            </div>

                            {/* 12 周热力图 */}
                            <div className="mt-4">
                              <div className="mono-label mb-2 flex items-center justify-between">
                                <span>{t('orbit.heatmap')} · 12W</span>
                                <span className="text-[10px] normal-case tracking-normal text-[var(--text-muted)]">
                                  {t('orbit.heatmapHint')}
                                </span>
                              </div>
                              <div className="overflow-x-auto no-scrollbar">
                                <div
                                  className="grid min-w-[300px] gap-1"
                                  style={{
                                    gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
                                    gridAutoFlow: 'column',
                                    gridAutoColumns: 'minmax(0, 1fr)',
                                  }}
                                >
                                  {days.map((day) => {
                                    const dayChecked = isChecked(orbit.checkins, habit.id, day)
                                    return (
                                      <span
                                        key={day}
                                        title={`${day} · ${dayChecked ? t('orbit.checked') : '—'}`}
                                        className="aspect-square w-full rounded-[3px]"
                                        style={{
                                          background: dayChecked ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
                                          opacity: dayChecked ? 0.85 : 1,
                                          boxShadow: day === today ? '0 0 0 1px var(--accent)' : undefined,
                                        }}
                                      />
                                    )
                                  })}
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </GlassPanel>
        </ScrollReveal>
      </div>
    </section>
  )
}
