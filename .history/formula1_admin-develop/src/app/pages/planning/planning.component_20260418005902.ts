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

  // Données
  schedules: any[] = [];
  sessions: any[] = [];
  allInstructors: any[] = [];
  allCandidates: any[] = [];

  selectedFilterInstructor: number | null = null;

  // Calendar
  jours: string[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  // Modal
  isEditMode = false;
  selectedSession: any = {
    candidate_id: null,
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

  // ==================== CHARGEMENT DES DONNÉES ====================

  loadInstructors() {
    this.instructorService.getAll().subscribe({
      next: (data: any) => {
        this.allInstructors = Array.isArray(data) ? data : (data.records || []);
        console.log('✅ Moniteurs chargés:', this.allInstructors.length);
      },
      error: (err) => console.error('Erreur chargement moniteurs:', err)
    });
  }

  loadCandidates() {
    this.candidateService.getAllCandidates().subscribe({
      next: (data: any) => {
        this.allCandidates = Array.isArray(data) ? data : (data.records || []);
        console.log('✅ Candidats chargés:', this.allCandidates.length);
      },
      error: (err) => console.error('Erreur chargement candidats:', err)
    });
  }

  loadAllData() {
    this.loadSchedules();
    this.loadSessions();
  }

  loadSchedules() {
    const obs = this.selectedFilterInstructor 
      ? this.planningService.getByInstructor(this.selectedFilterInstructor)
      : this.planningService.getAll();

    obs.subscribe({
      next: (data: any) => {
        this.schedules = Array.isArray(data) ? data : (data.records || []);
      },
      error: (err) => console.error('Error loading schedules:', err)
    });
  }

  loadSessions() {
    let query = '?join=candidate&join=candidate.instructor';

    if (this.selectedFilterInstructor) {
      query += `&where[candidate][instructorId]=${this.selectedFilterInstructor}`;
    }

    this.sessionService.getAll(query).subscribe({
      next: (data: any) => {
        const rawData = Array.isArray(data) ? data : (data.records || data || []);
        this.sessions = rawData.map((s: any) => ({
          ...s,
          start_time: s.start_time ? new Date(s.start_time) : null,
          end_time:   s.end_time ? new Date(s.end_time) : null,
        }));
        console.log('✅ Sessions chargées:', this.sessions.length);
      },
      error: (err) => console.error('Error loading sessions:', err)
    });
  }

  // ==================== FILTRES ====================

  onInstructorFilterChange() {
    this.loadAllData();
  }

  // ==================== MODAL - CHOIX CANDIDAT ====================

  onCandidateSearchChange() {
    const value = this.selectedSession.candidate_name?.trim();
    if (!value) {
      this.selectedSession.candidate_id = null;
      this.selectedSession.instructor_name = '';
      return;
    }

    const found = this.allCandidates.find(c => {
      const fullName = `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`.trim().toLowerCase();
      return fullName === value.toLowerCase();
    });

    if (found) {
      this.selectedSession.candidate_id = found.id;

      // Affichage automatique du moniteur du candidat
      const instr = found.instructor || found.Instructor;
      this.selectedSession.instructor_name = instr 
        ? `${instr.firstName || instr.first_name || ''} ${instr.lastName || instr.last_name || ''}`.trim()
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
      const dayStr = this.getDayString(s.start_time);
      return dayStr === jourStr;
    });
  }

  getCandidateName(s: any): string {
    const c = s.candidate;
    return c 
      ? `${c.firstName || c.first_name || ''} ${c.lastName || c.last_name || ''}`.trim() 
      : 'Inconnu';
  }

  getInstructorName(s: any): string {
    const instr = s.candidate?.instructor || s.candidate?.Instructor;
    return instr 
      ? `${instr.firstName || instr.first_name || ''} ${instr.lastName || instr.last_name || ''}`.trim() 
      : 'Inconnu';
  }

  formatTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    return isNaN(date.getTime()) ? '' : date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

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

  getEventClass(type: string): string {
    switch ((type || '').toLowerCase()) {
      case 'conduite': return 'bg-conduite';
      case 'code':     return 'bg-code';
      case 'créneau':
      case 'creneau':  return 'bg-creneau';
      default:         return 'bg-conduite';
    }
  }

  // ==================== CALENDAR NAVIGATION ====================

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

  // ==================== MODAL CRUD ====================

  openAddModal() {
    this.isEditMode = false;
    this.selectedSession = {
      candidate_id: null,
      start_time: '',
      end_time: '',
      type_session: 'Conduite',
      instructor_name: ''
    };
  }

  openEditModal(s: any) {
    this.isEditMode = true;
    this.selectedSession = { ...s };
  }

  saveSession() {
    if (!this.selectedSession.candidate_id) {
      console.error("Veuillez sélectionner un candidat");
      return;
    }

    if (this.isEditMode && this.selectedSession.id) {
      this.sessionService.update(this.selectedSession.id, this.selectedSession).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Update error:', err)
      });
    } else {
      this.sessionService.create(this.selectedSession).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Create error:', err)
      });
    }
  }

  confirmDeletion() {
    if (this.selectedSession.id) {
      this.sessionService.delete(this.selectedSession.id).subscribe({
        next: () => this.loadSessions(),
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  // ==================== PRIVATE HELPERS ====================

  private getDayString(date: Date): string {
    const joursNom = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    return joursNom[date.getDay()] + ' ' + date.getDate();
  }
}