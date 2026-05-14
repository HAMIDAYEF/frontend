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

  schedules: any[] = [];   // Instructor time slots (planning)
  sessions: any[] = [];    // Booked sessions with candidates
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

  // Load all instructor schedules (planning slots)
  loadSchedules() {
    if (this.selectedFilterInstructor) {
      this.planningService.getByInstructor(this.selectedFilterInstructor).subscribe({
        next: (data: any) => {
          this.schedules = Array.isArray(data) ? data : (data.records || []);
          console.log('✅ Schedules for instructor loaded:', this.schedules);
        },
        error: (err) => console.error('Error loading schedules:', err)
      });
    } else {
      this.planningService.getAll().subscribe({
        next: (data: any) => {
          this.schedules = Array.isArray(data) ? data : (data.records || []);
          console.log('✅ All schedules loaded:', this.schedules);
        },
        error: (err) => console.error('Error loading all schedules:', err)
      });
    }
  }

  // Load booked sessions (with candidate join)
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
    console.log('Filter changed to instructor:', this.selectedFilterInstructor);
    this.loadSchedules();   // Reload schedules when filter changes
  }

  // Filter sessions for a specific day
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

  // Filter schedules (time slots) for a specific day
  getFilteredSchedulesForDay(jourStr: string): any[] {
    return this.schedules.filter(s => {
      if (!s.startTime && !s.start_time) return false;
      const start = new Date(s.startTime || s.start_time);
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = joursNom[start.getDay()] + ' ' + start.getDate();
      return currentDay === jourStr;
    });
  }

  getInstructorName(s: any): string {
    const instructor = s.instructor || s.instructor_info;
    return instructor 
      ? `${instructor.first_name || instructor.firstName || ''} ${instructor.last_name || instructor.lastName || ''}`.trim()
      : 'Moniteur non assigné';
  }

  getCandidateName(s: any): string {
    const candidate = s.candidate || s.candidate_info;
    return candidate 
      ? `${candidate.first_name || candidate.firstName || ''} ${candidate.last_name || candidate.lastName || ''}`.trim()
      : 'Candidat inconnu';
  }

  formatTime(d: Date | string): string {
    if (!d) return '';
    const date = typeof d === 'string' ? new Date(d) : d;
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  getEventStyles(s: any) {
    if (!s.start_time) return {};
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

  // Calendar navigation
  generateWeek(base: Date) {
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    this.jours = [];
    const temp = new Date(base);
    const dayOfWeek = temp.getDay();
    temp.setDate(temp.getDate() - dayOfWeek);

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
      status: 'Planifiée',
      type_session: 'Conduite',
      instructor_id: null,
      candidate_id: null,
      start_time: '',
      end_time: ''
    };
  }

  openEditModal(session: any) {
    this.isEditMode = true;
    this.selectedSession = {
      ...session,
      start_time: session.start_time ? this.formatDateForInput(session.start_time) : '',
      end_time: session.end_time ? this.formatDateForInput(session.end_time) : '',
      candidate_name: this.getCandidateName(session),
      instructor_name: this.getInstructorName(session)
    };
  }

  formatDateForInput(date: Date | string): string {
    if (!date) return '';
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
      this.sessionService.update(this.selectedSession.id, payload).subscribe(() => {
        this.loadSessions();
      });
    } else {
      this.sessionService.create(payload).subscribe(() => {
        this.loadSessions();
      });
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadSessions());
    }
  }
}