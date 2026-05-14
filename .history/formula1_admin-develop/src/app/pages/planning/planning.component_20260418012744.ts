
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../services/planning.service';
import { SessionService }  from '../../services/session.service';
import { ApiService }      from '../../services/api.service';

// ── Lightweight local interfaces (avoid hard dependency on model files) ──────
interface Instructor { id: number; firstName: string; lastName: string; }
interface Candidate  { id: number; firstName: string; lastName: string; instructorId: number; }
interface SessionItem {
  id: number;
  candidateId: number;
  start_time:  Date | null;
  end_time:    Date | null;
  type_session: string;
  status: string;
  candidate?: {
    id: number; firstName: string; lastName: string;
    instructor?: Instructor;
  };
}

@Component({
  selector:    'app-planning',
  standalone:  true,
  imports:     [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls:   ['./planning.component.scss'],
})
export class PlanningComponent implements OnInit {

  // ── Data ──────────────────────────────────────────────────
  schedules:   any[]        = [];   // InstructorSchedule rows
  sessions:    SessionItem[] = [];   // Session rows (with nested candidate.instructor)
  allInstructors: Instructor[] = [];
  allCandidates:  Candidate[]  = [];

  // ── Calendar ──────────────────────────────────────────────
  jours:       string[] = [];
  heures:      number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate: Date     = new Date();

  // ── Sidebar filter ────────────────────────────────────────
  selectedFilterInstructor: number | null = null;

  // ── Modal state ───────────────────────────────────────────
  isEditMode = false;
  selectedSession: any = this.emptySession();

  constructor(
    private planningService: PlanningService,
    private sessionService:  SessionService,
    private apiService:      ApiService,
  ) {}

  // ── Lifecycle ─────────────────────────────────────────────

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInstructors();
    this.loadCandidates();
    this.loadSchedules();
    this.loadSessions();
  }

  // ══════════════════════════════════════════════════════════
  //  DATA LOADERS
  // ══════════════════════════════════════════════════════════

  /**
   * Load InstructorSchedule rows.
   * The API returns records with a nested `instructor` object.
   * When a filter is active, only the selected instructor's slots are loaded.
   */
  loadSchedules(): void {
    const obs$ = this.selectedFilterInstructor
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    obs$.subscribe({
      next: (data: any) => {
        // Handle both { records: [] }  and  plain array
        this.schedules = Array.isArray(data) ? data : (data.records ?? []);
      },
      error: (err) => console.error('[loadSchedules]', err),
    });
  }

  /**
   * Load Session rows.
   * The backend MUST return the nested shape:
   *   session.candidate.instructor  (see session.service.js)
   *
   * We convert start/end strings to Date objects here so template
   * methods receive proper Date instances.
   */
  loadSessions(): void {
    this.sessionService.getAll().subscribe({
      next: (data: any) => {
        const raw: any[] = Array.isArray(data) ? data : (data?.records ?? []);
        this.sessions = raw.map(s => ({
          ...s,
          start_time: s.start_time ? new Date(s.start_time) : null,
          end_time:   s.end_time   ? new Date(s.end_time)   : null,
        }));
      },
      error: (err) => console.error('[loadSessions]', err),
    });
  }

  /** All instructors — used for the sidebar filter dropdown */
  loadInstructors(): void {
    this.apiService.getAll('instructor').subscribe({
      next: (res: any) => {
        this.allInstructors = res?.records ?? res ?? [];
      },
      error: (err) => console.error('[loadInstructors]', err),
    });
  }

  /**
   * All candidates — used for the modal datalist.
   * Each candidate object includes `instructorId` which lets us
   * auto-fill the instructor field when a candidate is selected.
   */
  loadCandidates(): void {
    this.apiService.getAll('candidate').subscribe({
      next: (res: any) => {
        this.allCandidates = res?.records ?? res ?? [];
      },
      error: (err) => console.error('[loadCandidates]', err),
    });
  }

  // ══════════════════════════════════════════════════════════
  //  CALENDAR FILTERS
  // ══════════════════════════════════════════════════════════

  /**
   * Returns InstructorSchedule slots for a given day string (e.g. "lun 14").
   * These are shown as the light-blue background availability bands.
   * When a filter is active, loadSchedules() already limits the array,
   * so we only need the date match here.
   */
  getFilteredSchedulesForDay(jourStr: string): any[] {
    return this.schedules.filter(s => {
      const start = new Date(s.startTime ?? s.start_time);
      if (isNaN(start.getTime())) return false;
      return this.toDayLabel(start) === jourStr;
    });
  }

  /**
   * Returns Session items for a given day string.
   * Instructor filter uses the NESTED path:
   *   session.candidate.instructor.id  ← correct ✅
   * NOT session.instructor_id          ← that field doesn't exist ❌
   */
  getFilteredSessionsForDay(jourStr: string): SessionItem[] {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;

      const matchesDate = this.toDayLabel(s.start_time) === jourStr;

      const matchesInstructor = this.selectedFilterInstructor
        ? Number(s.candidate?.instructor?.id) === Number(this.selectedFilterInstructor)
        : true;

      return matchesDate && matchesInstructor;
    });
  }

  // ══════════════════════════════════════════════════════════
  //  DISPLAY HELPERS
  // ══════════════════════════════════════════════════════════

  /** "lun 14" from a Date — used for day-column matching */
  toDayLabel(d: Date): string {
    const names = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return `${names[d.getDay()]} ${d.getDate()}`;
  }

  /** Candidate display name from the nested object */
  getCandidateName(s: SessionItem): string {
    const c = s.candidate;
    if (!c) return 'Candidat inconnu';
    return `${c.firstName ?? ''} ${c.lastName ?? ''}`.trim() || 'Candidat inconnu';
  }

  /**
   * Instructor display name from the DOUBLY-NESTED object.
   * Path: session → candidate → instructor
   */
  getInstructorName(s: SessionItem): string {
    const i = s.candidate?.instructor;
    if (!i) return 'Moniteur inconnu';
    return `${i.firstName ?? ''} ${i.lastName ?? ''}`.trim() || 'Moniteur inconnu';
  }

  /** Instructor name for a schedule slot (single-level nesting) */
  getScheduleInstructorName(schedule: any): string {
    const i = schedule.instructor;
    if (!i) return '';
    return `${i.firstName ?? i.first_name ?? ''} ${i.lastName ?? i.last_name ?? ''}`.trim();
  }

  formatTime(d: any): string {
    if (!d) return '';
    const date = d instanceof Date ? d : new Date(d);
    return isNaN(date.getTime()) ? '' : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // ── Positioning (px-based, 1 minute = 1 px, origin = 7h) ──

  getEventStyles(s: SessionItem): Record<string, string> {
    if (!s.start_time || !s.end_time) return {};
    const top      = (s.start_time.getHours() - 7) * 60 + s.start_time.getMinutes();
    const duration = Math.max((s.end_time.getTime() - s.start_time.getTime()) / 60_000, 40);
    return { top: `${top}px`, height: `${duration}px`, left: '4%', width: '92%' };
  }

  getScheduleStyles(schedule: any): Record<string, string> {
    const start = new Date(schedule.startTime ?? schedule.start_time);
    const end   = new Date(schedule.endTime   ?? schedule.end_time);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return {};
    const top      = (start.getHours() - 7) * 60 + start.getMinutes();
    const duration = Math.max((end.getTime() - start.getTime()) / 60_000, 40);
    return { top: `${top}px`, height: `${duration}px`, left: '2%', width: '96%' };
  }

  getEventClass(type: string): string {
    switch ((type ?? '').toLowerCase()) {
      case 'code':              return 'event--code';
      case 'créneau':
      case 'creneau':           return 'event--creneau';
      case 'conduite':
      default:                  return 'event--conduite';
    }
  }

  // ══════════════════════════════════════════════════════════
  //  CALENDAR NAVIGATION
  // ══════════════════════════════════════════════════════════

  generateWeek(base: Date): void {
    const names  = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - base.getDay());
    this.jours   = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      return `${names[d.getDay()]} ${d.getDate()}`;
    });
  }

  onDateChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    const d   = new Date(val);
    if (!isNaN(d.getTime())) {
      this.currentDate = d;
      this.generateWeek(d);
      this.loadSchedules();
      this.loadSessions();
    }
  }

  nextWeek(): void {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.generateWeek(this.currentDate);
    this.loadSchedules();
    this.loadSessions();
  }

  prevWeek(): void {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.generateWeek(this.currentDate);
    this.loadSchedules();
    this.loadSessions();
  }

  // ══════════════════════════════════════════════════════════
  //  SIDEBAR FILTER
  // ══════════════════════════════════════════════════════════

  onInstructorFilterChange(): void {
    this.loadSchedules();   // re-fetches schedule slots for the selected instructor
    // Sessions are filtered client-side in getFilteredSessionsForDay()
  }

  // ══════════════════════════════════════════════════════════
  //  MODAL — OPEN
  // ══════════════════════════════════════════════════════════

  openAddModal(): void {
    this.isEditMode      = false;
    this.selectedSession = this.emptySession();
  }

  openEditModal(s: SessionItem): void {
    this.isEditMode = true;
    this.selectedSession = {
      ...s,
      // Text fields for the inputs
      candidate_name:  this.getCandidateName(s),
      instructor_name: this.getInstructorName(s),
      // candidate_id from the nested object (not s.instructor_id — doesn't exist)
      candidate_id:    s.candidateId ?? s.candidate?.id,
      // Datetime-local string for the inputs
      start_time: s.start_time instanceof Date ? this.toDatetimeLocal(s.start_time) : s.start_time,
      end_time:   s.end_time   instanceof Date ? this.toDatetimeLocal(s.end_time)   : s.end_time,
      type_session: (s as any).typeSession ?? s.type_session ?? 'Conduite',
    };
  }

  // ══════════════════════════════════════════════════════════
  //  MODAL — CANDIDATE SELECTED (auto-fill instructor)
  // ══════════════════════════════════════════════════════════

  /**
   * Called when the user types/selects in the candidate datalist.
   *
   * 1. Find the matching candidate in allCandidates
   * 2. Set candidate_id
   * 3. Use candidate.instructorId to look up the instructor in allInstructors
   * 4. Auto-fill (and disable) the instructor field
   */
  onCandidateSelected(): void {
    const typed = (this.selectedSession.candidate_name ?? '').trim();
    if (!typed) return;

    const candidate = this.allCandidates.find(c =>
      `${c.firstName ?? (c as any).first_name} ${c.lastName ?? (c as any).last_name}`.trim() === typed
    );

    if (!candidate) return;

    // Resolve the candidate id
    this.selectedSession.candidate_id = candidate.id;

    // Resolve the instructor via candidateId link
    const instructorId = candidate.instructorId ?? (candidate as any).instructor_id;
    const instructor   = this.allInstructors.find(i => i.id === Number(instructorId));

    if (instructor) {
      this.selectedSession.instructor_name =
        `${instructor.firstName ?? (instructor as any).first_name} ${instructor.lastName ?? (instructor as any).last_name}`.trim();
    } else {
      this.selectedSession.instructor_name = 'Moniteur non assigné';
    }
  }

  // ══════════════════════════════════════════════════════════
  //  MODAL — SAVE / DELETE
  // ══════════════════════════════════════════════════════════

  saveSession(): void {
    // Make sure the IDs are resolved (in case the user typed without picking from datalist)
    this.onCandidateSelected();

    const payload = {
      candidate_id: this.selectedSession.candidate_id,
      start_time:   (this.selectedSession.start_time as string)?.replace('T', ' '),
      end_time:     (this.selectedSession.end_time   as string)?.replace('T', ' '),
      type_session: this.selectedSession.type_session,
      status:       this.selectedSession.status ?? 'Planifiée',
    };

    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, payload as any)
        .subscribe({ next: () => this.loadSessions(), error: console.error });
    } else {
      this.sessionService.create(payload as any)
        .subscribe({ next: () => this.loadSessions(), error: console.error });
    }
  }

  confirmDeletion(): void {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id)
        .subscribe({ next: () => this.loadSessions(), error: console.error });
    }
  }

  // ══════════════════════════════════════════════════════════
  //  PRIVATE UTILITIES
  // ══════════════════════════════════════════════════════════

  private emptySession(): any {
    return {
      candidate_id:    null,
      candidate_name:  '',
      instructor_name: '',   // read-only, auto-filled by onCandidateSelected()
      start_time:      '',
      end_time:        '',
      status:          'Planifiée',
      type_session:    'Conduite',
    };
  }

  private toDatetimeLocal(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
}
