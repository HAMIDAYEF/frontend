import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({ 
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
  tempSlot: any = { 
    startTime: '08:00', 
    endTime: '09:00', 
    typeWork: 'conduite',
    isAvailable: true 
  };

  selectedDayIndex: number = 1; // Jour pour l'ajout de créneau
  selectedDayToAdd: number = 2; // Jour pour ajouter une nouvelle journée (Lundi par déf.)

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
    // Récupère l'ID (ex: 17) depuis l'URL
    const idParam = this.route.snapshot.paramMap.get('id');
    this.instructorId = Number(idParam);

    if (this.instructorId) {
      this.loadInstructorInfo();
      this.loadPlanning();
    }
  }

  // --- Chargement des données ---

  loadInstructorInfo() {
    this.instructorService.getById(this.instructorId).subscribe({
      next: (res: any) => {
        // On utilise firstName/lastName car c'est ce qu'on voit dans ton JSON de réponse
        this.instructorName = `${res.firstName || ''} ${res.lastName || ''}`.trim();
      },
      error: (err) => console.error("Erreur moniteur:", err)
    });
  }

  loadPlanning() {
    this.planningService.getByInstructor(this.instructorId).subscribe({
      next: (res: any) => {
        // On s'assure d'avoir un tableau propre
        const data = Array.isArray(res) ? res : (res.records || []);
        
        // Comme ta DB est en TIME, on garde les strings "HH:mm" directement
        this.currentPlanning = data; 
        this.updateVisibleDays();
      },
      error: (err) => console.error("Erreur planning:", err)
    });
  }

  // --- Logique d'affichage ---

  updateVisibleDays() {
    const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.scheduleDay)))];
    this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
    this.daysInPlanning.sort((a, b) => a.index - b.index);
  }

  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.scheduleDay) === dayIndex);
  }

  // --- Actions ---

  confirmAddDay() {
    const dayIndex = Number(this.selectedDayToAdd);
    // On n'ajoute que si le jour n'existe pas déjà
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
    // Reset du formulaire d'ajout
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
    // On trie par heure pour que l'affichage soit propre
    this.currentPlanning.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    this.updateVisibleDays();
  }

  // --- Sauvegarde ---

  saveAllChanges() {
    // On appelle ta méthode update() avec l'ID et le tableau de schedules
    this.planningService.update(this.instructorId, { schedules: this.currentPlanning })
      .subscribe({
        next: () => alert(`Planning de ${this.instructorName} enregistré avec succès !`),
        error: (err) => alert("Erreur lors de l'enregistrement.")
      });
  }

  cancelChanges() {
    if (confirm("Annuler toutes les modifications non enregistrées ?")) {
      this.loadPlanning();
    }
  }

  // Helper pour le nom du jour dans le HTML
  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }
}