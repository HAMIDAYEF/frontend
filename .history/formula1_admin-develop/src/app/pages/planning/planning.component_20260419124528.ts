import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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

  sessions: any[] = [];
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
    type_session: 'Conduite',
    instructor_name: ''
  };

  constructor(
    private sessionService: SessionService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit() {
    this.generateWeek(this.currentDate);
    this.loadInstructors();
    this.loadCandidates();
    this.loadSessions();
  }

  // ==================== CHARGEMENT DES DONNÉES ====================

  loadInstructors() {
    this.instructorService.getAll().subscribe({
      next: (data: any) => {
        this.allInstructors = Array.isArray(data) ? data : (data.records || []);
        console.log('✅ Moniteurs chargés:', this.allInstructors.length);
      },
      error: (err) => console.error('Erreur moniteurs', err)
    });
  }

  loadCandidates() {
    this.candidateService.getAllCandidates().subscribe({
      next: (data: any) => {
        this.allCandidates = Array.isArray(data) ? data : (data.records || []);
        console.log('✅ Candidats chargés:', this.allCandidates.length);
      },
      error: (err) => console.error('Erreur candidats', err)
    });
  }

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
          end_time:   s.endTime ? new Date(s.endTime) : null,
        }));
        console.log('✅ Sessions chargées:', this.sessions.length);
      },
      error: (err) => console.error('Erreur sessions', err)
    });
  }

  onInstructorFilterChange() {
    this.loadSessions();
  }

  // ==================== MODAL - CHOIX CANDIDAT ====================

  onCandidateSearchChange() {
    const value = this.selectedSession.candidate_name?.trim();
    if (!value) {
      this.selectedSession.candidate_id = null;
      this.selectedSession.instructor_id = null;
      this.selectedSession.instructor_name = '';
      return;
    }

    const found = this.allCandidates.find(c => {
      const fullName = `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`.trim().toLowerCase();
      return fullName === value.toLowerCase();
    });

    if (found) {
      this.selectedSession.candidate_id = found.id;
      this.selectedSession.instructor_id = found.instructorId || found.instructor_id;
      this.selectedSession.instructor_name = found.instructor 
        ? `${found.instructor.firstName || found.instructor.first_name || ''} ${found.instructor.lastName || found.instructor.last_name || ''}`.trim()
        : 'Moniteur non trouvé';
    } else {
      this.selectedSession.candidate_id = null;
      this.selectedSession.instructor_name = '';
    }
  }

  // ==================== HELPERS ====================

  getFilteredSessionsForDay(jourStr: string): any[] {
    return this.sessions.filter(s => {
      if (!s.start_time) return false;
      return this.toDayLabel(s.start_time) === jourStr;
    });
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
    this.loadSessions();
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.generateWeek(this.currentDate);
    this.loadSessions();
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.generateWeek(this.currentDate);
    this.loadSessions();
  }

  openAddModal() {
    this.isEditMode = false;
    this.selectedSession = {
      candidate_id: null,
      instructor_id: null,
      start_time: '',
      end_time: '',
      type_session: 'Conduite',
      instructor_name: ''
    };
  }

  openEditModal(s: any) {
    this.isEditMode = true;
    this.selectedSession = { 
      ...s,
      candidate_name: this.getCandidateName(s),
      instructor_name: this.getInstructorName(s)
    };
  }

  saveSession() {
    if (!this.selectedSession.candidate_id) {
      alert("Veuillez sélectionner un candidat");
      return;
    }

    const payload = {
      candidate_id: this.selectedSession.candidate_id,
      instructor_id: this.selectedSession.instructor_id,
      start_time: this.selectedSession.start_time,
      end_time: this.selectedSession.end_time,
      type_session: this.selectedSession.type_session
    };

    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, payload).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Update error', err)
      });
    } else {
      this.sessionService.create(payload as any).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Create error', err)
      });
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Delete error', err)
      });
    }
  }

  private toDayLabel(d: Date): string {
    const names = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return `${names[d.getDay()]} ${d.getDate()}`;
  }
}