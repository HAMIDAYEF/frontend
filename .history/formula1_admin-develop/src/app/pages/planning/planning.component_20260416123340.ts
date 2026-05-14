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

  sessions: any[] = [];
  allInstructors: any[] = [];
  allCandidates: any[] = [];
  selectedFilterInstructor: number | null = null;

  jours: string[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  isEditMode = false;
  selectedSession: any = { 
    id: null, 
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
    this.loadSessions();
  }

  // Load instructors for dropdown
  loadInstructors() {
    this.apiService.getAll<any>('instructor').subscribe({
      next: (res: any) => {
        this.allInstructors = res.records || res || [];
      },
      error: (err) => console.error('Error loading instructors:', err)
    });
  }

  // Load candidates for datalist
  loadCandidates() {
    this.apiService.getAll<any>('candidate').subscribe({
      next: (res: any) => {
        this.allCandidates = res.records || res || [];
      },
      error: (err) => console.error('Error loading candidates:', err)
    });
  }

  // Load sessions
  loadSessions() {
    this.sessionService.getAll().subscribe({
      next: (data: any) => {
        const rawData = Array.isArray(data) ? data : (data.records || data.data || []);

        this.sessions = rawData.map((s: any) => ({
          ...s,
          start_time: s.start_time ? new Date(s.start_time) : null,
          end_time:   s.end_time   ? new Date(s.end_time)   : null,
          instructor_info: s.instructor || s.instructor_id,
          candidate_info:  s.candidate  || s.candidate_id,
        }));

        console.log('✅ Sessions loaded:', this.sessions);
      },
      error: (err) => {
        console.error('❌ Error loading sessions:', err);
        this.sessions = [];
      }
    });
  }

  // Called when instructor filter changes
  onInstructorFilterChange() {
    console.log('Instructor filter changed to:', this.selectedFilterInstructor);
    // You can add specific logic later (e.g. load schedules for selected instructor)
    this.loadSessions(); // Refresh for now
  }

  // Search helper for candidate
  onCandidateSearchChange() {
    const searchValue = this.selectedSession.candidate_name?.trim();
    if (!searchValue) return;

    const found = this.allCandidates.find(c => 
      `${c.first_name || c.firstName} ${c.last_name || c.lastName}`.trim() === searchValue
    );
    if (found) this.selectedSession.candidate_id = found.id;
  }

  // Search helper for instructor
  onInstructorSearchChange() {
    const searchValue = this.selectedSession.instructor_name?.trim();
    if (!searchValue) return;

    const found = this.allInstructors.find(m => 
      `${m.first_name || m.firstName} ${m.last_name || m.lastName}`.trim() === searchValue
    );
    if (found) this.selectedSession.instructor_id = found.id;
  }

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

  getInstructorName(s: any): string {
    const instructor = s.instructor_info || s.instructor;
    return instructor 
      ? `${instructor.first_name || instructor.firstName || ''} ${instructor.last_name || instructor.lastName || ''}`.trim()
      : 'Moniteur non assigné';
  }

  getCandidateName(s: any): string {
    const candidate = s.candidate_info || s.candidate;
    return candidate 
      ? `${candidate.first_name || candidate.firstName || ''} ${candidate.last_name || candidate.lastName || ''}`.trim()
      : 'Candidat inconnu';
  }

  formatTime(d: Date): string {
    if (!d || !(d instanceof Date) || isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // Calendar methods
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
      end_time:   session.end_time   ? this.formatDateForInput(session.end_time)   : '',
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
    const payload = { ...this.selectedSession };
    
    if (payload.start_time) payload.start_time = payload.start_time.replace('T', ' ');
    if (payload.end_time)   payload.end_time   = payload.end_time.replace('T', ' ');

    delete payload.instructor_info;
    delete payload.candidate_info;
    delete payload.candidate_name;
    delete payload.instructor_name;

    if (this.isEditMode && payload.id) {
      this.sessionService.update(payload.id, payload).subscribe(() => this.loadSessions());
    } else {
      this.sessionService.create(payload).subscribe(() => this.loadSessions());
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => this.loadSessions());
    }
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
}