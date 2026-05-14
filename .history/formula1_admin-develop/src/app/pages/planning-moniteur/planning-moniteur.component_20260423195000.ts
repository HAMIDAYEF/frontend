
import { Component, NgModule, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({ 
  imports: [ CommonModule , FormsModule],
  selector: 'app-planning-moniteur',
  templateUrl: './planning-moniteur.component.html',
  styleUrls: ['./planning-moniteur.component.scss']
})
export class PlanningMoniteurComponent implements OnInit {
  instructorId!: number;
  instructorName: string = ''; // Pour afficher le nom dynamique
  currentPlanning: any[] = [];
  daysInPlanning: any[] = [];
  
  // Modèle temporaire pour la modale (Attributs Prisma)
  tempSlot: any = { 
    startTime: '08:00', 
    endTime: '09:00', 
    typeWork: 'conduite',
    isAvailable: true 
  };

  selectedDayIndex: number = 1;
  selectedDayToAdd: number = 2; // Par défaut Lundi (2)

  weekDays = [
    { index: 1, label: 'D', fullName: 'Dimanche' },
    { index: 2, label: 'L', fullName: 'Lundi' },
    { index: 3, label: 'M', fullName: 'Mardi' },
    { index: 4, label: 'M', fullName: 'Mercredi' },
    { index: 5, label: 'J', fullName: 'Jeudi' },
    { index: 6, label: 'V', fullName: 'Vendredi' },
    { index: 7, label: 'S', fullName: 'Samedi' }
  ];

  constructor(
    private route: ActivatedRoute,
    private planningService: PlanningService,
    private instructorService: InstructorService // Injection du nouveau service
  ) {}

  ngOnInit() {
    // 1. Récupère l'ID 17 de l'URL
    const idParam = this.route.snapshot.paramMap.get('id');
    this.instructorId = Number(idParam);

    if (this.instructorId) {
      this.loadInstructorInfo(); // 2. Charge le nom (Ahmed, etc.)
      this.loadPlanning();       // 3. Charge le planning
    }
  }

  // --- RÉCUPÉRATION DES DONNÉES ---

  loadInstructorInfo() {
    this.instructorService.getById(this.instructorId).subscribe({
      next: (res: any) => {
        // Adapte selon ton objet (ex: res.nom ou res.firstName)
        this.instructorName = `${res.nom || ''} ${res.prenom || ''}`.trim();
      },
      error: (err) => console.error("Erreur lors de la récupération du moniteur", err)
    });
  }

  loadPlanning() {
    this.planningService.getByInstructor(this.instructorId).subscribe({
      next: (res: any) => {
        this.currentPlanning = Array.isArray(res) ? res : (res.records || []);
        this.updateVisibleDays();
      },
      error: (err) => console.error("Erreur planning", err)
    });
  }

  updateVisibleDays() {
    const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.scheduleDay)))];
    this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
    this.daysInPlanning.sort((a, b) => a.index - b.index);
  }

  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.scheduleDay) === dayIndex);
  }

  // --- ACTIONS INTERFACE ---

  confirmAddDay() {
    const dayIndex = Number(this.selectedDayToAdd);
    if (!this.currentPlanning.some(p => p.scheduleDay === dayIndex)) {
      this.currentPlanning.push({
        startTime: '08:00',
        endTime: '12:00',
        typeWork: 'conduite',
        scheduleDay: dayIndex,
        instructorId: this.instructorId,
        isAvailable: true
      });
      this.updateVisibleDays();
    }
  }

  openTimeSlotModal(dayIndex: number) {
    this.selectedDayIndex = dayIndex;
    this.tempSlot = { 
      startTime: '08:00', 
      endTime: '09:00', 
      typeWork: 'conduite',
      isAvailable: true 
    };
  }

  confirmAddTimeSlot() {
    const newSlot = { 
      ...this.tempSlot, 
      scheduleDay: this.selectedDayIndex, 
      instructorId: this.instructorId 
    };
    this.currentPlanning.push(newSlot);
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    this.updateVisibleDays();
  }

  // --- PERSISTENCE ---

  saveAllChanges() {
    // Utilise la méthode update(id, data) du PlanningService
    this.planningService.update(this.instructorId, { schedules: this.currentPlanning })
      .subscribe({
        next: () => alert("Planning de " + this.instructorName + " enregistré !"),
        error: (err) => alert("Erreur lors de la sauvegarde")
      });
  }

  cancelChanges() {
    this.loadPlanning();
  }

  // Helpers pour le HTML
  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }

  get availableDaysToAdd() {
    return this.weekDays.filter(day => !this.daysInPlanning.some(d => d.index === day.index));
  }
}