import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({ 
  standalone: true,
  imports: [FormsModule, CommonModule],
  selector: 'app-planning-moniteur',
  templateUrl: './planning-moniteur.component.html',
  styleUrls: ['./planning-moniteur.component.scss']
})
export class PlanningMoniteurComponent implements OnInit {
  // --- Propriétés ---
  instructorId!: number;
  instructorName: string = 'Chargement...';
  currentPlanning: any[] = []; 
  daysInPlanning: any[] = [];  
  
  // Modèle pour la modale (doit matcher EXACTEMENT ton Prisma)
  // Comme en BD/Prisma c'est du String, on initialise avec des chaînes vides
  tempSlot: any = { 
    startTime: '08:00', 
    endTime: '09:00', 
    typeWork: 'conduite',
    isAvailable: true 
  };

  selectedDayIndex: number = 1; 
  selectedDayToAdd: number = 2; 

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
    private instructorService: InstructorService 
  ) {}

  ngOnInit() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.instructorId = Number(idParam);

    if (this.instructorId) {
      this.loadInstructorInfo();
      this.loadPlanning();
    }
  }

  // --- Fonctions manquantes ou corrigées ---

  // GETTER CRITIQUE : Calcule les jours restants pour le bouton "Ajouter une journée"
  get availableDaysToAdd() {
    return this.weekDays.filter(day => 
      !this.daysInPlanning.some(d => d.index === day.index)
    );
  }

  loadInstructorInfo() {
    this.instructorService.getById(this.instructorId).subscribe({
      next: (res: any) => {
        // Extraction du nom depuis la réponse réseau
        this.instructorName = `${res.firstName || ''} ${res.lastName || ''}`.trim();
      },
      error: (err) => console.error("Erreur moniteur:", err)
    });
  }

  loadPlanning() {
    this.planningService.getByInstructor(this.instructorId).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res.records || []);
        
        // CORRECTION IMPORTANTE : Transformation des dates ISO en HH:mm pour le HTML
        this.currentPlanning = data.map((slot: any) => ({
          ...slot,
          startTime: this.formatTime(slot.startTime),
          endTime: this.formatTime(slot.endTime)
        }));
        
        this.updateVisibleDays();
      }
    });
  }

  // Fonction utilitaire pour s'assurer que le format est "HH:mm" (String)
  formatTime(timeStr: string): string {
    if (!timeStr) return '08:00';
    // Si le backend envoie encore un format ISO (ex: 1970-01-01T10:00:00Z)
    if (timeStr.includes('T')) {
      return timeStr.split('T')[1].substring(0, 5);
    }
    // Si c'est déjà du String TIME (ex: 10:00:00), on garde les 5 premiers caractères
    return timeStr.substring(0, 5);
  }

  updateVisibleDays() {
    const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.scheduleDay)))];
    this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
    this.daysInPlanning.sort((a, b) => a.index - b.index);
  }

  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.scheduleDay) === dayIndex);
  }

  confirmAddDay() {
    const dayIndex = Number(this.selectedDayToAdd);
    if (!this.currentPlanning.some(p => Number(p.scheduleDay) === dayIndex)) {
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
    this.currentPlanning.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    this.updateVisibleDays();
  }

  saveAllChanges() {
    // Envoi du tableau au backend
    this.planningService.update(this.instructorId, { schedules: this.currentPlanning })
      .subscribe({
        next: () => alert(`Planning de ${this.instructorName} enregistré !`),
        error: (err) => alert("Erreur lors de l'enregistrement.")
      });
  }

  cancelChanges() {
    if (confirm("Annuler les modifications ?")) {
      this.loadPlanning();
    }
  }

  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }
}