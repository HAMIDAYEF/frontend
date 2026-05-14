import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlanningService } from '../../services/planning.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-planning-moniteur',
  templateUrl: './planning-moniteur.component.html',
  styleUrls: ['./planning-moniteur.component.scss'] ,
   imports: [CommonModule ,FormsModule],
})
export class PlanningMoniteurComponent implements OnInit {
  instructorId!: number;
  currentPlanning: any[] = [];
  originalPlanning: any[] = [];
  daysInPlanning: any[] = [];

  // Données pour les modales
  selectedDayIndex: number = 1;
  selectedDayToAdd: number = 2;
  tempSlot: any = { start_time: '08:00', end_time: '09:00', type_session: 'conduite' };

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
    private planningService: PlanningService
  ) {}

  ngOnInit() {
    // Récupère le "17" de l'URL automatiquement
    this.instructorId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadPlanning();
  }

  loadPlanning() {
    this.planningService.getByInstructor(this.instructorId).subscribe((res: any) => {
      const data = Array.isArray(res) ? res : (res.records || []);
      this.currentPlanning = JSON.parse(JSON.stringify(data));
      this.originalPlanning = JSON.parse(JSON.stringify(data));
      this.updateVisibleDays();
    });
  }

  updateVisibleDays() {
    const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.day_of_week)))];
    this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
  }

  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.day_of_week) === dayIndex);
  }

  // --- LOGIQUE ACTIONS ---

  confirmAddDay() {
    const day = this.weekDays.find(d => d.index === Number(this.selectedDayToAdd));
    if (day && !this.daysInPlanning.some(d => d.index === day.index)) {
      this.daysInPlanning.push(day);
      this.daysInPlanning.sort((a, b) => a.index - b.index);
      this.addDefaultSlot(day.index);
    }
  }
  addDefaultSlot(index: number) {
    throw new Error('Method not implemented.');
  }

  openTimeSlotModal(dayIndex: number) {
    this.selectedDayIndex = dayIndex;
    this.tempSlot = { 
      start_time: '08:00', 
      end_time: '09:00', 
      type_session: 'conduite',
      day_of_week: dayIndex,
      instructor_id: this.instructorId 
    };
  }

  confirmAddTimeSlot() {
    this.currentPlanning.push({ ...this.tempSlot });
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    this.updateVisibleDays();
  }

  saveAllChanges() {
    // On utilise la fonction update() existante de ton service
    this.planningService.update(this.instructorId, { planning: this.currentPlanning })
      .subscribe(() => alert("Planning mis à jour !"));
  }

  cancelChanges() {
    this.currentPlanning = JSON.parse(JSON.stringify(this.originalPlanning));
    this.updateVisibleDays();
  }

  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }

  get availableDaysToAdd() {
    return this.weekDays.filter(day => !this.daysInPlanning.some(d => d.index === day.index));
  }
}