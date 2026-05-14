import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

declare var bootstrap: any;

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

  // État de sélection
  selectedCandidate: any = null;
  selectedInstructorId: number | null = null; // L'ID du moniteur dont on voit le planning
  candidateSearchText: string = '';

  // Modales et Validation
  selectedSession: any = null;
  isTimeValid: boolean = true; 

  // Formulaire
  sessionForm: any = {
    startTime: '',
    endTime: '',
    typeSession: 'conduite',
    candidateId: null,
    instructorId: null,
    candidate_name: '',
    status: 'Planifiée'
  };

  // Calendrier
  jours: string[] = [];
  joursDates: Date[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  currentDate: Date = new Date();

  constructor(
    private sessionService: SessionService,
    private planningService: PlanningService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit(): void {
    this.updateWeekDays();
    this.loadInitialData();
  }

  loadInitialData() {
    this.instructorService.getAll().subscribe(data => this.allInstructors = data);
    this.candidateService.getAllCandidates().subscribe(data => this.allCandidates = data);
  }

  // --- LOGIQUE SÉLECTION CANDIDAT (Datalist) ---
  get filteredCandidates() {
    if (!this.candidateSearchText) return [];
    return this.allCandidates.filter(c => 
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(this.candidateSearchText.toLowerCase())
    );
  }

  selectCandidate(candidate: any) {
    this.selectedCandidate = candidate;
    this.sessionForm.candidateId = candidate.id;
    this.sessionForm.candidate_name = `${candidate.firstName} ${candidate.lastName}`;
    this.candidateSearchText = ''; 

    // AUTOMATISME : Si le candidat a un moniteur attitré, on l'affiche et on charge son planning
    if (candidate.instructorId) {
      this.selectedInstructorId = candidate.instructorId;
      this.loadPlanningData();
    }
  }

  // --- CHARGEMENT RÉACTIF DU PLANNING ---
  loadPlanningData() {
    if (!this.selectedInstructorId) return;

    // On charge les zones de travail (Schedules) du moniteur sélectionné
    this.planningService.getAll().subscribe(data => {
      this.schedules = data.filter((s: any) => s.instructorId === this.selectedInstructorId);
    });

    // On charge les réservations (Sessions) du moniteur sélectionné
    this.sessionService.getAll().subscribe(data => {
      this.sessions = data.filter((s: any) => s.instructorId === this.selectedInstructorId);
    });
  }

  // --- LOGIQUE PLANNING ---
  getFilteredSchedulesForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const d = this.joursDates[idx];
    if (!d) return [];
    const dayNum = d.getDay() === 0 ? 7 : d.getDay(); // Ajustement Dimanche = 7
    return this.schedules.filter((s: any) => Number(s.scheduleDay) === dayNum);
  }

  getSessionsForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const d = this.joursDates[idx];
    if (!d || !this.sessions) return [];
    return this.sessions.filter((s: any) => {
      return s.startTime && new Date(s.startTime).toDateString() === d.toDateString();
    });
  }

  handleSlotClick(jourLabel: string, heure: number) {
    if (!this.selectedInstructorId || !this.selectedCandidate) {
      alert("Sélectionnez un candidat et un moniteur d'abord.");
      return;
    }

    const idx = this.jours.indexOf(jourLabel);
    const date = new Date(this.joursDates[idx]);
    date.setHours(heure, 0, 0, 0);

    this.sessionForm.startTime = this.formatDateForInput(date);
    let end = new Date(date);
    end.setHours(heure + 1);
    this.sessionForm.endTime = this.formatDateForInput(end);
    this.sessionForm.instructorId = this.selectedInstructorId;
    
    this.checkValidation();
    const modal = new bootstrap.Modal(document.getElementById('reservationModal'));
    modal.show();
  }

  // --- STYLES ET UTILS ---
  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  getEventStyles(s: any) {
    const start = new Date(s.startTime);
    const end = new Date(s.endTime);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getHours() * 60 + end.getMinutes()) - (start.getHours() * 60 + start.getMinutes());
    return {
      'top.px': top, 'height.px': height, 'position': 'absolute', 'width': '100%', 'z-index': '10'
    };
  }

  checkValidation() {
    // Logique de vérification si le créneau est dans une zone colorée (schedules)
    if (!this.sessionForm.startTime || !this.sessionForm.endTime) return;
    const start = new Date(this.sessionForm.startTime);
    const end = new Date(this.sessionForm.endTime);
    const dayIdx = start.getDay() === 0 ? 7 : start.getDay(); 
    
    const daySchedules = this.schedules.filter((s: any) => Number(s.scheduleDay) === dayIdx);

    this.isTimeValid = daySchedules.some((p: any) => {
      const [hS, mS] = p.startTime.split(':').map(Number);
      const [hE, mE] = p.endTime.split(':').map(Number);
      const pStart = new Date(start); pStart.setHours(hS, mS, 0);
      const pEnd = new Date(start); pEnd.setHours(hE, mE, 0);
      return start >= pStart && end <= pEnd;
    });
  }

  saveSession() {
    this.sessionService.create(this.sessionForm).subscribe(() => {
      this.loadPlanningData();
      const modal = bootstrap.Modal.getInstance(document.getElementById('reservationModal'));
      modal.hide();
    });
  }

  updateWeekDays() {
    this.jours = []; this.joursDates = [];
    const noms = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    let tempDate = new Date(this.currentDate);
    let diff = tempDate.getDate() - tempDate.getDay() + (tempDate.getDay() === 0 ? -6 : 1);
    let monday = new Date(tempDate.setDate(diff));

    for (let i = 0; i < 7; i++) {
      let d = new Date(monday); d.setDate(monday.getDate() + i);
      this.jours.push(`${noms[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  formatDateForInput(d: Date): string {
    return d.toLocaleString('sv-SE').replace(' ', 'T').slice(0, 16);
  }

  onDateChange(e: any) {
    this.currentDate = new Date(e.target.value);
    this.updateWeekDays();
    this.loadPlanningData();
  }
}