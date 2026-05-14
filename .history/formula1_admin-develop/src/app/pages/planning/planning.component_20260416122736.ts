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
    this.loadSessions();           // Keep your existing session load
  }

  // Load instructors for the dropdown
  loadInstructors() {
    this.apiService.getAll<any>('instructor').subscribe((res: any) => {
      this.allInstructors = res.records || res;
    });
  }

  // Load sessions (you already have this working)
  loadSessions() {
    this.sessionService.getAll().subscribe((data: any[]) => {
      this.sessions = (Array.isArray(data) ? data : data.records || []).map(s => ({
        ...s,
        start_time: new Date(s.start_time),
        end_time: new Date(s.end_time),
      }));
    });
  }

  // Called when user changes instructor filter
  onInstructorFilterChange() {
    if (this.selectedFilterInstructor) {
      // Load only this instructor's schedules
      this.planningService.getByInstructor(this.selectedFilterInstructor).subscribe((data: any) => {
        console.log('Schedules for instructor:', data);
        // You can merge this with sessions later if needed
      });
    } else {
      // Load all schedules
      this.planningService.getAll().subscribe((data: any) => {
        console.log('All schedules:', data);
      });
    }
  }

  // Rest of your methods (kept clean)
  getFilteredSessionsForDay(jourStr: string) {
    return this.sessions.filter(s => {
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
    return s.instructor?.firstName || s.instructor?.first_name 
      ? `${s.instructor.firstName || s.instructor.first_name} ${s.instructor.lastName || s.instructor.last_name}`
      : 'Moniteur non assigné';
  }

  getCandidateName(s: any): string {
    return s.candidate?.firstName || s.candidate?.first_name 
      ? `${s.candidate.firstName || s.candidate.first_name} ${s.candidate.lastName || s.candidate.last_name}`
      : 'Candidat inconnu';
  }

  // ... keep all your other methods (generateWeek, onDateChange, nextWeek, prevWeek, openAddModal, etc.)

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

  saveSession() {
    const payload = { ...this.selectedSession };
    if (this.isEditMode) {
      this.sessionService.update(payload.id, payload).subscribe(() => this.loadSessions());
    } else {
      this.sessionService.create(payload).subscribe(() => this.loadSessions());
    }
  }
}