import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../services/planning.service';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {

  schedules: any[] = [];   // Créneaux disponibles des moniteurs
  sessions: any[] = [];    // Séances réservées avec candidat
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
    private sessionService: SessionService
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInstructors();
    this.loadCandidates();
    this.loadAllData();
  }

  // Charger tout (schedules + sessions)
  loadAllData() {
    this.loadSchedules();
    this.loadSessions();
  }

  loadSchedules() {
    const obs = this.selectedFilterInstructor 
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    obs.subscribe({
      next: (data) => {
        this.schedules = Array.isArray(data) ? data : (data.records || []);
      },
      error: (err) => console.error('Error loading schedules:', err)
    });
  }

loadSessions() {
  // Important: join candidate and instructor
  this.sessionService.getAll('?join=candidate&join=instructor').subscribe({
    next: (data: any) => {
      // Handle both direct array and { records: [] } response
      const rawData = Array.isArray(data) ? data : (data.records || data || []);

      this.sessions = rawData.map((s: any) => ({
        ...s,
        start_time: s.start_time ? new Date(s.start_time) : null,
        end_time:   s.end_time   ? new Date(s.end_time)   : null,
      }));

      console.log('✅ Sessions loaded (with candidate + instructor joins):', this.sessions);
    },
    error: (err) => console.error('Error loading sessions:', err)
  });
}
  loadInstructors() {
    // À adapter selon ton ApiService ou InstructorService
    // Pour l'instant on suppose que tu as une méthode getAll sur instructor
    // Si tu as un InstructorService, utilise-le
  }

  loadCandidates() {
    // Pareil pour les candidats
  }

  // ==================== FILTER ====================

  onInstructorFilterChange() {
    this.loadSchedules();
  }

  // ==================== FILTERED DATA FOR DAY ====================

  getFilteredSchedulesForDay(jourStr: string): any[] {
    return this.schedules.filter(s => {
      const start = new Date(s.startTime || s.start_time);
      if (isNaN(start.getTime())) return false;
      const dayStr = this.getDayString(start);
      return dayStr === jourStr;
    });
  }

  getFilteredSessionsForDay(jourStr: string): any[] {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;
      const dayStr = this.getDayString(s.start_time);
      const matchesInstructor = this.selectedFilterInstructor 
        ? Number(s.instructor_id) === this.selectedFilterInstructor 
        : true;
      return dayStr === jourStr && matchesInstructor;
    });
  }

  private getDayString(date: Date): string {
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return joursNom[date.getDay()] + ' ' + date.getDate();
  }

  // ==================== NAME HELPERS (avec joins) ====================

  getCandidateName(s: any): string {
    const c = s.candidate;
    if (c) return `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`.trim();
    return s.candidate_name || 'Inconnu';
  }

  getInstructorName(s: any): string {
    const i = s.instructor;
    if (i) return `${i.firstName || i.first_name || ''} ${i.lastName || i.last_name || ''}`.trim();
    return s.instructor_name || 'Inconnu';
  }

  formatTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    return isNaN(date.getTime()) ? '' : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // ==================== STYLES ====================

  getEventStyles(s: any) {
    if (!s.start_time || !s.end_time) return {};
    const startHour = s.start_time.getHours();
    const startMin = s.start_time.getMinutes();
    const duration = (s.end_time.getTime() - s.start_time.getTime()) / (1000 * 60);
    return {
      top: ((startHour - 7) * 60 + startMin) + 'px',
      height: Math.max(duration, 40) + 'px',
      left: '6%',
      width: '88%'
    };
  }

  getScheduleStyles(s: any) {
    const start = new Date(s.startTime || s.start_time);
    const end = new Date(s.endTime || s.end_time);
    const startHour = start.getHours();
    const startMin = start.getMinutes();
    const duration = (end.getTime() - start.getTime()) / (1000 * 60);
    return {
      top: ((startHour - 7) * 60 + startMin) + 'px',
      height: Math.max(duration, 40) + 'px',
      left: '4%',
      width: '92%',
      backgroundColor: '#f0f9ff',
      border: '1px dashed #3b82f6',
      opacity: '0.75'
    };
  }

  getEventClass(type: string): string {
    switch ((type || '').toLowerCase()) {
      case 'conduite': return 'bg-conduite';
      case 'code':     return 'bg-code';
      case 'créneau':
      case 'creneau':  return 'bg-creneau';
      default:         return 'bg-conduite';
    }
  }

  // ==================== CALENDAR NAV ====================

  generateWeek(base: Date) {
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    this.jours = [];
    let temp = new Date(base);
    temp.setDate(temp.getDate() - temp.getDay());

    for (let i = 0; i < 7; i++) {
      const d = new Date(temp);
      d.setDate(temp.getDate() + i);
      this.jours.push(joursNom[d.getDay()] + ' ' + d.getDate());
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

  // ==================== MODAL ====================

  openAddModal() {
    this.isEditMode = false;
    this.selectedSession = {
      candidate_id: null,
      instructor_id: null,
      start_time: '',
      end_time: '',
      type_session: 'Conduite'
    };
  }

  openEditModal(s: any) {
    this.isEditMode = true;
    this.selectedSession = { ...s };
  }

  saveSession() {
    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, this.selectedSession).subscribe(() => this.loadSessions());
    } else {
      this.sessionService.create(this.selectedSession).subscribe(() => this.loadSessions());
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadSessions());
    }
  }
}