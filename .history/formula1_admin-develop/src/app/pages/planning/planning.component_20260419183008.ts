import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { ApiService } from '../../services/api.service';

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

  jours: string[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  isEditMode = false;
  selectedSession: any = { 
    id: null, candidate_id: null, instructor_id: null, 
    start_time: '', end_time: '', status: 'Planifiée', type_session: 'Conduite',
    candidate_name: '', instructor_name: '' 
  };

  constructor(
    private sessionService: SessionService,
    private planningService: PlanningService,
    private apiService: ApiService 
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInitialData();
    this.loadSchedules();
    this.loadSessions();
  }

  loadInitialData() {
    this.apiService.getAll<any>('instructor').subscribe((res: any) => {
      this.allInstructors = Array.isArray(res) ? res : (res.records || []);
    });

    this.apiService.getAll<any>('candidate').subscribe((res: any) => {
      this.allCandidates = Array.isArray(res) ? res : (res.records || []);
    });
  }

  loadSchedules() {
    const load$ = this.selectedFilterInstructor
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    load$.subscribe({
      next: (data: any) => {
        this.schedules = Array.isArray(data) ? data : (data.records || []);
      },
      error: (err) => console.error('❌ Erreur chargement plannings', err)
    });
  }

  loadSessions() {
    const options = '?join=candidate&join=instructor&include=session.*,instructor.first_name,instructor.last_name,candidate.first_name,candidate.last_name';

    this.sessionService.getAll(options).subscribe({
      next: (data: any) => {
        const rawData = Array.isArray(data) ? data : (data.records || []);
        this.sessions = rawData.map((s: any) => ({
          ...s,
          start_time: new Date((s.start_time || '').replace(' ', 'T')),
          end_time: new Date((s.end_time || '').replace(' ', 'T')),
          candidate_info: s.candidate_id,
          instructor_info: s.instructor_id,
          candidate_id: s.candidate_id?.id || s.candidate_id,
          instructor_id: s.instructor_id?.id || s.instructor_id
        }));
      },
      error: (err) => console.error('❌ Erreur chargement séances', err)
    });
  }

  getInstructorName(s: any): string {
    const info = s.instructor_info || s.instructor_id;
    if (info && typeof info === 'object' && info.first_name) {
      return `${info.first_name} ${info.last_name}`;
    }
    const found = this.allInstructors.find(m => m.id == (info?.id || info));
    return found ? `${found.first_name} ${found.last_name}` : 'Non assigné';
  }

  getCandidateName(s: any): string {
    const info = s.candidate_info || s.candidate_id;
    if (info && typeof info === 'object' && info.first_name) {
      return `${info.first_name} ${info.last_name}`;
    }
    const found = this.allCandidates.find(c => c.id == (info?.id || info));
    return found ? `${found.first_name} ${found.last_name}` : 'Inconnu';
  }

  getFilteredSessionsForDay(jourStr: string) {
    return this.sessions.filter(s => {
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = (joursNom[s.start_time.getDay()] + ' ' + s.start_time.getDate());
      const matchesDate = currentDay === jourStr;
      
      const instructorId = s.instructor_id;
      const matchesInstructor = this.selectedFilterInstructor 
        ? Number(instructorId) === Number(this.selectedFilterInstructor) 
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
    }
  }

  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.generateWeek(this.currentDate); }
  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.generateWeek(this.currentDate); }

  openAddModal() { 
    this.isEditMode = false; 
    this.selectedSession = { 
      status: 'Planifiée', type_session: 'Conduite', instructor_id: null, candidate_id: null,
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
      candidate_name: this.getCandidateName(session),
      instructor_name: this.getInstructorName(session)
    };
  }

  onCandidateSearchChange() {
    const found = this.allCandidates.find(c => 
      `${c.first_name} ${c.last_name}` === this.selectedSession.candidate_name
    );
    if (found) this.selectedSession.candidate_id = found.id;
  }

  onInstructorSearchChange() {
    const found = this.allInstructors.find(m => 
      `${m.first_name} ${m.last_name}` === this.selectedSession.instructor_name
    );
    if (found) this.selectedSession.instructor_id = found.id;
  }

  onInstructorFilterChange() {
    this.loadSchedules();
  }

  saveSession() {
    const payload = { ...this.selectedSession };
    payload.start_time = payload.start_time.replace('T', ' ');
    payload.end_time = payload.end_time.replace('T', ' ');
    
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
    return {
      'top': (s.start_time.getHours() - 7) * 60 + s.start_time.getMinutes() + 'px',
      'height': (s.end_time.getTime() - s.start_time.getTime()) / (1000 * 60) + 'px',
      'left': '2%',
      'width': '96%'
    };
  }

  getEventClass(type: string) {
    const t = (type || '').toLowerCase();
    if (t === 'code') return 'bg-code text-white';
    if (t === 'créneau' || t === 'creneau') return 'bg-creneau text-white';
    return 'bg-conduite text-white';
  }

  formatTime(d: Date) { return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }}