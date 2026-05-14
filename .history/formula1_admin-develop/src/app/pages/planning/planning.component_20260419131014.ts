import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { PlanningService } from '../../services/planning.service';
import { SessionService } from '../../services/session.service';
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

  schedules: any[] = [];   // Planning = grille de référence
  sessions: any[] = [];    // Séances à afficher

  allInstructors: any[] = [];
  allCandidates: any[] = [];

  selectedFilterInstructor: number | null = null;

  jours: string[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  isEditMode = false;
  selectedSession: any = {
    candidate_id: null,
    instructor_id: null,
    start_time: '',
    end_time: '',
    type_session: 'Conduite'
  };

  constructor(
    private planningService: PlanningService,
    private sessionService: SessionService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInstructors();
    this.loadCandidates();
    this.loadAllData();
  }

  loadAllData() {
    this.loadSchedules();
    this.loadSessions();
  }

  loadInstructors() {
    this.instructorService.getAll().subscribe({
      next: (data) => this.allInstructors = Array.isArray(data) ? data : (data.records || []),
      error: err => console.error('Erreur moniteurs', err)
    });
  }

  loadCandidates() {
    this.candidateService.getAllCandidates().subscribe({
      next: (data) => this.allCandidates = Array.isArray(data) ? data : (data.records || []),
      error: err => console.error('Erreur candidats', err)
    });
  }

  // Charger le planning (grille de référence)
  loadSchedules() {
    const obs = this.selectedFilterInstructor 
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    obs.subscribe({
      next: (data: any) => {
        this.schedules = Array.isArray(data) ? data : (data.records || []);
        console.log('Planning chargé :', this.schedules.length);
      },
      error: err => console.error('Erreur planning', err)
    });
  }

  // Charger les sessions
  loadSessions() {
    let query = '?join=candidate&join=instructor';

    if (this.selectedFilterInstructor) {
      query += `&where[instructorId]=${this.selectedFilterInstructor}`;
    }

    this.sessionService.getAll(query).subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data.records || []);
        this.sessions = raw.map((s: any) => ({
          ...s,
          start_time: s.startTime ? new Date(s.startTime) : null,
          end_time: s.endTime ? new Date(s.endTime) : null,
        }));
        console.log('Sessions chargées :', this.sessions.length);
      },
      error: err => console.error('Erreur sessions', err)
    });
  }

  onInstructorFilterChange() {
    this.loadAllData();
  }

  onCandidateSearchChange() {
    const value = this.selectedSession.candidate_name?.trim();
    if (!value) return;

    const found = this.allCandidates.find(c => {
      const name = `${c.firstName || ''} ${c.lastName || ''}`.trim().toLowerCase();
      return name === value.toLowerCase();
    });

    if (found) {
      this.selectedSession.candidate_id = found.id;
      this.selectedSession.instructor_id = found.instructorId || found.instructor_id;
    }
  }

  // ==================== FILTERING ====================

  getFilteredSchedulesForDay(jourStr: string): any[] {
    return this.schedules.filter(s => {
      const start = new Date(s.startTime || s.start_time);
      return this.toDayLabel(start) === jourStr;
    });
  }

  getFilteredSessionsForDay(jourStr: string): any[] {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;
      return this.toDayLabel(s.start_time) === jourStr;
    });
  }

  toDayLabel(d: Date): string {
    const names = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return `${names[d.getDay()]} ${d.getDate()}`;
  }

  getCandidateName(s: any): string {
    const c = s.candidate;
    return c ? `${c.firstName || ''} ${c.lastName || ''}`.trim() : 'Inconnu';
  }

  getInstructorName(s: any): string {
    const i = s.instructor;
    return i ? `${i.firstName || ''} ${i.lastName || ''}`.trim() : 'Inconnu';
  }

  formatTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    return isNaN(date.getTime()) ? '' : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  getEventStyles(s: any) {
    const start = s.start_time || s.startTime;
    const end = s.end_time || s.endTime;
    if (!start || !end) return {};

    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const duration = Math.max((end.getTime() - start.getTime()) / 60000, 40);

    return { top: `${top}px`, height: `${duration}px`, left: '6%', width: '88%' };
  }

  getEventClass(type: string): string {
    switch ((type || '').toLowerCase()) {
      case 'code': return 'event--code';
      case 'créneau':
      case 'creneau': return 'event--creneau';
      default: return 'event--conduite';
    }
  }

  generateWeek(base: Date) {
    const names = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    this.jours = [];
    let temp = new Date(base);
    temp.setDate(temp.getDate() - temp.getDay());
    for (let i = 0; i < 7; i++) {
      const d = new Date(temp);
      d.setDate(temp.getDate() + i);
      this.jours.push(`${names[d.getDay()]} ${d.getDate()}`);
    }
  }

  onDateChange(event: any) {
    this.currentDate = new Date(event.target.value);
    this.generateWeek(this.currentDate);
    this.loadAllData();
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
    this.selectedSession = { candidate_id: null, instructor_id: null, start_time: '', end_time: '', type_session: 'Conduite' };
  }

  openEditModal(s: any) {
    this.isEditMode = true;
    this.selectedSession = { ...s };
  }

  saveSession() {
    if (!this.selectedSession.candidate_id) return;

    const payload = {
      candidate_id: this.selectedSession.candidate_id,
      instructor_id: this.selectedSession.instructor_id,
      start_time: this.selectedSession.start_time,
      end_time: this.selectedSession.end_time,
      type_session: this.selectedSession.type_session
    };

    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, payload).subscribe(() => this.loadAllData());
    } else {
      this.sessionService.create(payload as any).subscribe(() => this.loadAllData());
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadAllData());
    }
  }
}