import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { ApiService } from '../../services/api.service'; // On injecte l'API service
import { Session } from '../../models/session.model';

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
    id: null, candidate_id: null, instructor_id: null, 
    start_time: '', end_time: '', status: 'Planifiée', session_type: 'Conduite' 
  };

  // Ajout de ApiService ici
  constructor(
    private sessionService: SessionService,
    private apiService: ApiService 
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInitialData();
    this.loadSessions();
  }

  loadInitialData() {
    this.apiService.getAll<any>('instructor').subscribe((res: any) => {
      this.allInstructors = res.records || res;
    });

    this.apiService.getAll<any>('candidate').subscribe((res: any) => {
      this.allCandidates = res.records || res;
    });
  }

  loadSessions() {
    const options = '?join=candidate&join=instructor&include=session.*,instructor.first_name,instructor.last_name,candidate.first_name,candidate.last_name';

    this.sessionService.getAll(options).subscribe((data: any[]) => {
      this.sessions = data.map(s => ({
        ...s,
        type_session: s.type_session || 'Conduite', 
        start_time: new Date(s.start_time.replace(' ', 'T')),
        end_time: new Date(s.end_time.replace(' ', 'T')),
        instructor_info: s.instructor_id, 
        candidate_info: s.candidate_id,
        instructor_id: s.instructor_id?.id || s.instructor_id,
        candidate_id: s.candidate_id?.id || s.candidate_id
      }));
    });
  }

  getFilteredSessionsForDay(jourStr: string) {
    return this.sessions.filter(s => {
      const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
      const currentDay = (joursNom[s.start_time.getDay()] + ' ' + s.start_time.getDate());
      const matchesDate = currentDay === jourStr;
      
      const matchesInstructor = this.selectedFilterInstructor 
        ? Number(s.instructor_id) === Number(this.selectedFilterInstructor) 
        : true;

      return matchesDate && matchesInstructor;
    });
  }

  getInstructorName(s: any): string {
    return s.instructor_info?.first_name 
      ? `${s.instructor_info.first_name} ${s.instructor_info.last_name}` 
      : 'Moniteur non assigné';
  }

  getCandidateName(s: any): string {
    return s.candidate_info?.first_name 
      ? `${s.candidate_info.first_name} ${s.candidate_info.last_name}` 
      : 'Candidat inconnu';
  }

  formatDateForInput(date: Date): string {
    if (!(date instanceof Date) || isNaN(date.getTime())) return '';
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  // --- Méthodes Calendrier ---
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

  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.generateWeek(this.currentDate); }
  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.generateWeek(this.currentDate); }

  openAddModal() { 
    this.isEditMode = false; 
    this.selectedSession = { 
      status: 'Planifiée', type_session: 'Conduite', instructor_id: null, candidate_id: null,
      start_time: this.formatDateForInput(new Date()),
      end_time: this.formatDateForInput(new Date())
    }; 
  }

  openEditModal(session: any) {
    this.isEditMode = true;
    this.selectedSession = { 
      ...session,
      start_time: this.formatDateForInput(session.start_time),
      end_time: this.formatDateForInput(session.end_time),
      candidate_name: session.candidate_info ? `${session.candidate_info.first_name} ${session.candidate_info.last_name}` : '',
      instructor_name: session.instructor_info ? `${session.instructor_info.first_name} ${session.instructor_info.last_name}` : ''
    };
  }

  saveSession() {
    const payload = { ...this.selectedSession };
    
    payload.start_time = payload.start_time.replace('T', ' ');
    payload.end_time = payload.end_time.replace('T', ' ');
    
  
    delete payload.instructor_info;
    delete payload.candidate_info;
    delete payload.instructor_name; 

    if (this.isEditMode) {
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
    return {
      'top': (s.start_time.getHours() - 7) * 60 + s.start_time.getMinutes() + 'px',
      'height': (s.end_time.getTime() - s.start_time.getTime()) / (1000 * 60) + 'px',
      'left': '5%',
      'width': '90%'
    };
  }

  getEventClass(type: string) {
    const sessionType = (type || 'conduite').toLowerCase();

   switch(sessionType) {
    case 'code': 
      return 'bg-code'; // Correspond à .bg-code dans ton SCSS
    case 'créneau': 
    case 'creneau': // Au cas où l'accent manque en BDD
      return 'bg-creneau'; // Correspond à .bg-creneau
    case 'conduite':
      return 'bg-conduite'; // Correspond à .bg-conduite
    default:
      return 'bg-conduite'; // Valeur par défaut
   }
  }

  formatTime(d: Date) { 
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); 
  }

  onCandidateSearchChange() {
  const found = this.allCandidates.find(c => 
    (c.first_name + ' ' + c.last_name) === this.selectedSession.candidate_name
  );
  if (found) this.selectedSession.candidate_id = found.id;
}

onInstructorSearchChange() {
  const found = this.allInstructors.find(m => 
    (m.first_name + ' ' + m.last_name) === this.selectedSession.instructor_name
  );
  if (found) this.selectedSession.instructor_id = found.id;
}
}