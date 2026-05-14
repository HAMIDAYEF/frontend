import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../services/planning.service';
import { SessionService } from '../../services/session.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {

  schedules: any[] = [];   // Instructor schedules
  sessions: any[] = [];    // Booked sessions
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
    status: 'Planifiée',
    type_session: 'Conduite'
  };

  constructor(
    private planningService: PlanningService,
    private sessionService: SessionService,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInstructors();
    this.loadCandidates();
    this.loadSchedules();
    this.loadSessions();
  }

  // ==================== LOAD DATA ====================

  loadSchedules() {
    const obs = this.selectedFilterInstructor 
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    obs.subscribe({
      next: (data: any) => {
        this.schedules = Array.isArray(data) ? data : (data.records || []);
        console.log('✅ Schedules loaded:', this.schedules);
      },
      error: (err) => console.error('Error loading schedules:', err)
    });
  }

  loadSessions() {
    this.sessionService.getAll().subscribe({
      next: (data: any) => {
        const rawData = Array.isArray(data) ? data : (data.records || []);
        this.sessions = rawData.map((s: any) => ({
          ...s,
          start_time: s.start_time ? new Date(s.start_time) : null,
          end_time: s.end_time ? new Date(s.end_time) : null,
        }));
        console.log('✅ Sessions loaded:', this.sessions);
      },
      error: (err) => console.error('Error loading sessions:', err)
    });
  }

  loadInstructors() {
    this.apiService.getAll('instructor').subscribe((res: any) => {
      this.allInstructors = res.records || res || [];
    });
  }

  loadCandidates() {
    this.apiService.getAll('candidate').subscribe((res: any) => {
      this.allCandidates = res.records || res || [];
    });
  }

  onInstructorFilterChange() {
    this.loadSchedules();
  }

  // ==================== FILTERS ====================

  getFilteredSessionsForDay(jourStr: string): any[] {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = joursNom[s.start_time.getDay()] + ' ' + s.start_time.getDate();
      const matchesDate = currentDay === jourStr;
      const matchesInstructor = this.selectedFilterInstructor 
        ? Number(s.instructor_id) === Number(this.selectedFilterInstructor) 
        : true;
      return matchesDate && matchesInstructor;
    });
  }

  getFilteredSchedulesForDay(jourStr: string): any[] {
    return this.schedules.filter(s => {
      const start = new Date(s.startTime || s.start_time);
      if (isNaN(start.getTime())) return false;
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = joursNom[start.getDay()] + ' ' + start.getDate();
      return currentDay === jourStr;
    });
  }

  // ==================== HELPERS ====================

  getInstructorName(item: any): string {
    const instructor = item.instructor || item.instructor_info;
    return instructor 
      ? `${instructor.first_name || instructor.firstName || ''} ${instructor.last_name || instructor.lastName || ''}`.trim()
      : 'Moniteur inconnu';
  }

  getCandidateName(item: any): string {
    const candidate = item.candidate || item.candidate_info;
    return candidate 
      ? `${candidate.first_name || candidate.firstName || ''} ${candidate.last_name || candidate.lastName || ''}`.trim()
      : 'Candidat inconnu';
  }

  formatTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    return isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getEventStyles(s: any) {
    if (!s.start_time || !s.end_time) return {};
    const startHour = s.start_time.getHours();
    const startMin = s.start_time.getMinutes();
    const duration = (s.end_time.getTime() - s.start_time.getTime()) / (1000 * 60);

    return {
      'top': ((startHour - 7) * 60 + startMin) + 'px',
      'height': duration + 'px',
      'left': '5%',
      'width': '90%'
    };
  }

  getScheduleStyles(schedule: any) {
    const start = new Date(schedule.startTime || schedule.start_time);
    const end = new Date(schedule.endTime || schedule.end_time);
    const startHour = start.getHours();
    const startMin = start.getMinutes();
    const duration = (end.getTime() - start.getTime()) / (1000 * 60);

    return {
      'top': ((startHour - 7) * 60 + startMin) + 'px',
      'height': duration + 'px',
      'left': '5%',
      'width': '90%',
      'backgroundColor': '#f0f8ff',
      'border': '1px solid #0d6efd'
    };
  }

  getEventClass(type: string): string {
    const sessionType = (type || 'conduite').toLowerCase();
    switch (sessionType) {
      case 'code': return 'bg-code';
      case 'créneau':
      case 'creneau': return 'bg-creneau';
      case 'conduite': return 'bg-conduite';
      default: return 'bg-conduite';
    }
  }

  // ==================== SEARCH HELPERS ====================

  onCandidateSearchChange() {
    const value = this.selectedSession.candidate_name?.trim();
    if (!value) return;

    const found = this.allCandidates.find(c => 
      `${c.first_name || c.firstName} ${c.last_name || c.lastName}`.trim() === value
    );
    if (found) this.selectedSession.candidate_id = found.id;
  }

  onInstructorSearchChange() {
    const value = this.selectedSession.instructor_name?.trim();
    if (!value) return;

    const found = this.allInstructors.find(m => 
      `${m.first_name || m.firstName} ${m.last_name || m.lastName}`.trim() === value
    );
    if (found) this.selectedSession.instructor_id = found.id;
  }

  // ==================== CALENDAR NAVIGATION ====================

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
    }
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.generateWeek(this.currentDate);
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.generateWeek(this.currentDate);
  }

  openAddModal() {
    this.isEditMode = false;
    this.selectedSession = {
      candidate_id: null,
      instructor_id: null,
      start_time: '',
      end_time: '',
      status: 'Planifiée',
      type_session: 'Conduite'
    };
  }

  openEditModal(session: any) {
    this.isEditMode = true;
    this.selectedSession = { ...session };
  }

  saveSession() {
    const payload = {
      candidate_id: this.selectedSession.candidate_id,
      instructor_id: this.selectedSession.instructor_id,
      start_time: this.selectedSession.start_time?.replace('T', ' '),
      end_time: this.selectedSession.end_time?.replace('T', ' '),
      type_session: this.selectedSession.type_session,
      status: this.selectedSession.status || 'Planifiée'
    };

    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, payload).subscribe(() => this.loadSessions());
    } else {
      this.sessionService.create(payload as any).subscribe(() => this.loadSessions());
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadSessions());
    }
  }
}