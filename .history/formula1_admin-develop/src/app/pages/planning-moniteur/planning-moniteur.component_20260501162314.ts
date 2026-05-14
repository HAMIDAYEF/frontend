import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

declare var bootstrap: any;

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
   
  };

  // Pour l'édition
  editingSlot: any = null;
  selectedDayIndex: number = 1; 
  selectedDayToAdd: number = 2;

  // Feedback modal state
  feedbackTitle: string = '';
  feedbackMessage: string = '';
  feedbackType: 'success' | 'danger' = 'success';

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

  // N'oubliez pas de déclarer Bootstrap en haut de votre fichier (juste après les imports)
// pour éviter les erreurs de compilation : 
// declare var bootstrap: any;

confirmAddDay() {
  const dayIndex = Number(this.selectedDayToAdd);
  
  if (!this.currentPlanning.some(p => Number(p.scheduleDay) === dayIndex)) {
    // 1. On prépare la modale pour le nouveau jour (initialisation des données)
    this.openTimeSlotModal(dayIndex);
    
    // 2. On s'assure que le jour apparaît visuellement dans la liste
    const dayObj = this.weekDays.find(d => d.index === dayIndex);
    if (dayObj && !this.daysInPlanning.find(d => d.index === dayIndex)) {
      this.daysInPlanning.push(dayObj);
      this.daysInPlanning.sort((a, b) => a.index - b.index);
    }

    // 3. On déclenche l'ouverture automatique de la modale d'horaire
    // On utilise un léger délai pour laisser la modale précédente se fermer proprement
    setTimeout(() => {
      const modalElement = document.getElementById('addTimeSlotModal');
      if (modalElement) {
        const modalInstance = new (window as any).bootstrap.Modal(modalElement);
        modalInstance.show();
      }
    }, 150);
  }
}

  openTimeSlotModal(dayIndex: number) {
    this.selectedDayIndex = dayIndex;
    this.tempSlot = { 
      startTime: '08:00', 
      endTime: '09:00', 
      typeWork: 'conduite',
  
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

  openEditSlotModal(slot: any) {
    this.editingSlot = slot;
    this.tempSlot = { 
      startTime: slot.startTime, 
      endTime: slot.endTime, 
      typeWork: slot.typeWork
    };
  }

  confirmEditSlot() {
    if (this.editingSlot) {
      this.editingSlot.startTime = this.tempSlot.startTime;
      this.editingSlot.endTime = this.tempSlot.endTime;
      this.editingSlot.typeWork = this.tempSlot.typeWork;
      this.currentPlanning.sort((a, b) => a.startTime.localeCompare(b.startTime));
      this.editingSlot = null;
    }
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    this.updateVisibleDays();
  }

  saveAllChanges() {
    // Envoi du tableau au backend
    this.planningService.update(this.instructorId, { schedules: this.currentPlanning })
      .subscribe({
        next: () => this.showFeedbackModal('success', 'Planification enregistrée', `Planning de ${this.instructorName} enregistré avec succès !`),
        error: (err) => this.showFeedbackModal('danger', 'Erreur', 'Impossible d\'enregistrer le planning. Veuillez réessayer.')
      });
  }

  private showFeedbackModal(type: 'success' | 'danger', title: string, message: string): void {
    this.feedbackType = type;
    this.feedbackTitle = title;
    this.feedbackMessage = message;

    const modalEl = document.getElementById('feedbackModal');
    if (modalEl) {
      const modal = new bootstrap.Modal(modalEl);
      modal.show();
    }
  }

  cancelChanges() {
    const modalEl = document.getElementById('cancelConfirmModal');
    if (modalEl) {
      const modal = new bootstrap.Modal(modalEl);
      modal.show();
    }
  }

  confirmCancel() {
    this.loadPlanning();
    const modalEl = document.getElementById('cancelConfirmModal');
    if (modalEl) {
      const modal = bootstrap.Modal.getInstance(modalEl);
      modal?.hide();
    }
  }

  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }
}