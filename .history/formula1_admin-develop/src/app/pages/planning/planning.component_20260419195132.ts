import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {
  schedules: any[] = [];
  sessions: any[] = [];
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   
  selectedFilterInstructor: number | null = null;

  sessionTypes = [
    { value: 'CONDUITE', label: 'Conduite' },
    { value: 'CODE', label: 'Code' },
    { value: 'CRENEAU', label: 'Créneau' }
  ];

  jours: string[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  isEditMode = false;
  selectedSession: any = { 
    id: null, candidate_id: null, instructor_id: null, 
    start_time: '', end_time: '', status: 'Planifiée', type_session: 'CONDUITE',
    candidate_name: '', instructor_name: '' 
  };

  constructor(
    private sessionService: SessionService,
    private planningService: PlanningService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInitialData();
    this.loadAllData();
  }

  loadInitialData() {
    this.instructorService.getAll().subscribe({
      next: (res: any) => this.allInstructors = Array.isArray(res) ? res : (res.records || []),
      error: (err) => console.error('❌ Erreur chargement moniteurs', err)
    });

    this.candidateService.getAllCandidates().subscribe({
      next: (res: any) => this.allCandidates = Array.isArray(res) ? res : (res.records || []),
      error: (err) => console.error('❌ Erreur chargement candidats', err)
    });
  }

  loadAllData() {
    this.loadSchedules();
    this.loadSessions();
  }

  loadSchedules() {
    const load$ = this.selectedFilterInstructor
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    load$.subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data.records || []);
        this.schedules = raw.map((s: any) => ({
          ...s,
          start_time: this.parseDate(s.start_time || s.startTime),
          end_time: this.parseDate(s.end_time || s.endTime),
          instructor: s.instructor || s.instructor_info || s.instructor_id,
          instructor_id: (s.instructor && s.instructor.id) || s.instructor_id || s.instructorId
        }));
      },
      error: (err) => console.error('❌ Erreur chargement plannings', err)
    });
  }

  loadSessions() {
    let query = '?join=candidate';
    if (this.selectedFilterInstructor) {
      query += `&where[instructorId]=${this.selectedFilterInstructor}`;
    }

    this.sessionService.getAll(query).subscribe({
      next: (data: any) => {
        const rawData = Array.isArray(data) ? data : (data.records || []);
        this.sessions = rawData.map((s: any) => {
          const candidate = s.candidate || s.candidate_info || s.candidate_id;
          const nestedInstructor = candidate && (candidate.instructor || candidate.instructor_info);

          return {
            ...s,
            start_time: this.parseDate(s.start_time || s.startTime),
            end_time: this.parseDate(s.end_time || s.endTime),
            candidate,
            instructor: s.instructor || s.instructor_info || nestedInstructor || s.instructor_id,
            candidate_id: (candidate && candidate.id) || s.candidate_id || s.candidateId,
            instructor_id: (s.instructor && s.instructor.id) || (nestedInstructor && nestedInstructor.id) || s.instructor_id || s.instructorId,
            type_session: this.normalizeSessionType(s.type_session || s.typeSession || s.type || 'CONDUITE')
          };
        });
      },
      error: (err) => console.error('❌ Erreur chargement séances', err)
    });
  }

  getInstructorName(s: any): string {
    const info = s.instructor || s.instructor_info || s.candidate?.instructor || s.candidate?.instructor_info || s.instructor_id;
    const displayName = this.getDisplayName(info);
    if (displayName) return displayName;
    const found = this.allInstructors.find(m => m.id == info);
    return found ? this.getDisplayName(found) : 'Non assigné';
  }

  getCandidateName(s: any): string {
    const info = s.candidate || s.candidate_info || s.candidate_id;
    const displayName = this.getDisplayName(info);
    if (displayName) return displayName;
    const found = this.allCandidates.find(c => c.id == info);
    return found ? this.getDisplayName(found) : 'Inconnu';
  }

  getDisplayName(person: any): string {
    if (!person) return '';
    if (typeof person === 'string') return person;
    const first = person.first_name || person.firstName || '';
    const last = person.last_name || person.lastName || '';
    return `${first} ${last}`.trim();
  }

  normalizeSessionType(type: string): string {
    if (!type) return 'CONDUITE';
    const normalized = type.toString().trim().toLowerCase();
    if (normalized === 'code') return 'CODE';
    if (normalized === 'créneau' || normalized === 'creneau' || normalized === 'créneaux' || normalized === 'creneaux') return 'CRENEAU';
    if (normalized === 'conduite') return 'CONDUITE';
    if (normalized === 'CODE') return 'CODE';
    if (normalized === 'CRENEAU') return 'CRENEAU';
    if (normalized === 'CONDUITE') return 'CONDUITE';
    return 'CONDUITE';
  }

  getSessionTypeLabel(type: string): string {
    const normalized = this.normalizeSessionType(type);
    if (normalized === 'CODE') return 'Code';
    if (normalized === 'CRENEAU') return 'Créneau';
    return 'Conduite';
  }

  toDayLabel(date: Date): string {
    if (!date) return '';
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return `${joursNom[date.getDay()]} ${date.getDate()}`;
  }

  parseDate(value: any): Date | null {
    if (!value) return null;
    const date = new Date(value.toString().replace(' ', 'T'));
    return isNaN(date.getTime()) ? null : date;
  }

  getFilteredSessionsForDay(jourStr: string) {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = `${joursNom[s.start_time.getDay()]} ${s.start_time.getDate()}`;
      const matchesDate = currentDay === jourStr;
      const matchesInstructor = this.selectedFilterInstructor
        ? Number(s.instructor_id) === Number(this.selectedFilterInstructor)
        : true;
      return matchesDate && matchesInstructor;
    });
  }

  getFilteredSchedulesForDay(jourStr: string) {
    return this.schedules.filter(s => {
      if (!s.start_time) return false;
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = `${joursNom[s.start_time.getDay()]} ${s.start_time.getDate()}`;
      const matchesDate = currentDay === jourStr;
      const matchesInstructor = this.selectedFilterInstructor
        ? Number(s.instructor_id) === Number(this.selectedFilterInstructor)
        : true;
      return matchesDate && matchesInstructor;
    });
  }

  formatDateForInput(date: Date): string {
    if (!(date instanceof Date) || isNaN(date.getTime())) return '';
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  generateWeek(base: Date) {
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    this.jours = [];
    const temp = new Date(base);
    temp.setDate(temp.getDate() - temp.getDay());
    for (let i = 0; i < 7; i++) {
      const d = new Date(temp);
      d.setDate(temp.getDate() + i);
      this.jours.push(joursNom[d.getDay()] + ' ' + d.getDate());
    }
  }

  onDateChange(event: any) {
    const selected = new Date(event.target.value);
    if (!isNaN(selected.getTime())) {
      this.currentDate = selected;
      this.generateWeek(selected);
      this.loadAllData();
    }
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.generateWeek(this.currentDate);
    this.loadAllData();
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.generateWeek(this.currentDate);
    this.loadAllData();
  }

  openAddModal() { 
    this.isEditMode = false; 
    this.selectedSession = { 
      status: 'Planifiée', type_session: 'CONDUITE', instructor_id: null, candidate_id: null,
      start_time: this.formatDateForInput(new Date()),
      end_time: this.formatDateForInput(new Date()),
      candidate_name: '', instructor_name: ''
    }; 
  }

  openEditModal(session: any) {
    this.isEditMode = true;
    this.selectedSession = { 
      ...session,
      start_time: this.formatDateForInput(session.start_time),
      end_time: this.formatDateForInput(session.end_time),
      type_session: this.normalizeSessionType(session.type_session || session.typeSession || session.type),
      candidate_name: this.getCandidateName(session),
      instructor_name: this.getInstructorName(session)
    };
  }

  onCandidateSearchChange() {
    const value = (this.selectedSession.candidate_name || '').trim().toLowerCase();
    const found = this.allCandidates.find(c => this.getDisplayName(c).toLowerCase() === value);
    this.selectedSession.candidate_id = found ? found.id : null;
  }

  onInstructorSearchChange() {
    const value = (this.selectedSession.instructor_name || '').trim().toLowerCase();
    const found = this.allInstructors.find(m => this.getDisplayName(m).toLowerCase() === value);
    this.selectedSession.instructor_id = found ? found.id : null;
  }

  onInstructorFilterChange() {
    this.loadAllData();
  }

  saveSession() {
    const payload = { ...this.selectedSession };
    payload.start_time = payload.start_time.replace('T', ' ');
    payload.end_time = payload.end_time.replace('T', ' ');
    payload.type_session = this.normalizeSessionType(payload.type_session || payload.typeSession || payload.type);
    
    if (typeof payload.instructor_id === 'object') payload.instructor_id = payload.instructor_id.id;
    if (typeof payload.candidate_id === 'object') payload.candidate_id = payload.candidate_id.id;

    delete payload.candidate_info; delete payload.instructor_info;
    delete payload.candidate_name; delete payload.instructor_name;

    const action: Observable<any> = this.isEditMode ? 
      this.sessionService.update(payload.id, payload) : 
      this.sessionService.create(payload);

    action.subscribe({
      next: () => this.loadSessions(),
      error: (err) => console.error("Erreur", err)
    });
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadSessions());
    }
  }

  getEventStyles(s: any) {
    if (!s.start_time || !s.end_time) return {};
    const start = s.start_time instanceof Date ? s.start_time : new Date(s.start_time);
    const end = s.end_time instanceof Date ? s.end_time : new Date(s.end_time);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return {};

    return {
      top: `${(start.getHours() - 7) * 60 + start.getMinutes()}px`,
      height: `${Math.max((end.getTime() - start.getTime()) / (1000 * 60), 40)}px`,
      left: '2%',
      width: '96%'
    };
  }

  getScheduleStyles(s: any) {
    if (!s.start_time || !s.end_time) return {};
    const start = s.start_time instanceof Date ? s.start_time : new Date(s.start_time);
    const end = s.end_time instanceof Date ? s.end_time : new Date(s.end_time);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return {};

    return {
      top: `${(start.getHours() - 7) * 60 + start.getMinutes()}px`,
      height: `${Math.max((end.getTime() - start.getTime()) / (1000 * 60), 40)}px`,
      left: '0%',
      width: '100%',
      opacity: '0.35'
    };
  }

  getEventClass(type: string) {
    const t = (type || '').toLowerCase();
    if (t === 'code') return 'bg-code text-white';
    if (t === 'créneau' || t === 'creneau') return 'bg-creneau text-white';
    return 'bg-conduite text-white';
  }

  formatTime(d: Date) { return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }}