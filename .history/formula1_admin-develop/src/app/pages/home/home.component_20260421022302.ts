import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  // --- ÉTATS ---
  isLoadingExams: boolean = true;
  isEditMode: boolean = false;

  // --- DONNÉES ---
  exams: any[] = [];
  allCandidates: any[] = [
    { id: 1, firstName: 'Sarah', lastName: 'L.' },
    { id: 2, firstName: 'Amine', lastName: 'K.' },
    { id: 3, firstName: 'Sofiane', lastName: 'M.' }
  ];
  allInstructors: any[] = [
    { id: 1, firstName: 'Ahmed', lastName: 'BENALI' },
    { id: 2, firstName: 'Said', lastName: 'AMRANI' }
  ];
  sessionTypes = [
    { label: 'Conduite', value: 'Conduite' },
    { label: 'Code', value: 'Code' },
    { label: 'Examen', value: 'Examen' }
  ];

  // --- FORMULAIRES ---
  form: any = { firstName: '', lastName: '', birthDate: '', registrationDate: new Date().toISOString().split('T')[0], phone: '', email: '', licenseType: 'B', bloodType: 'A+', address: '', totalPrice: 0 };
  
  selectedSession: any = { candidate_name: '', instructor_name: '', start_time: '', end_time: '', type_session: 'Conduite' };

  newPayment: any = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
  
  // Recherche Paiement
  searchCandidateText: string = '';
  showSuggestions: boolean = false;
  filteredCandidates: any[] = [];
  instructorName: string = '';

  constructor() {}

  ngOnInit(): void {
    this.loadExamsOfTheWeek();
  }

  loadExamsOfTheWeek(): void {
    this.isLoadingExams = true;
    // Simulation API
    setTimeout(() => {
      this.exams = [
        { date: '22 Avril 2026', time: '09:30', candidate: 'Sarah L.', type: 'Code' },
        { date: '24 Avril 2026', time: '14:00', candidate: 'Amine K.', type: 'Conduite' }
      ];
      this.isLoadingExams = false;
    }, 1000);
  }

  // --- LOGIQUE PAIEMENT ---
  onSearchCandidate(): void {
    if (this.searchCandidateText.length > 1) {
      this.showSuggestions = true;
      this.filteredCandidates = this.allCandidates.filter(c => 
        (c.firstName + ' ' + c.lastName).toLowerCase().includes(this.searchCandidateText.toLowerCase())
      );
    } else { this.showSuggestions = false; }
  }

  selectCandidate(c: any): void {
    this.newPayment.candidate_id = c.id;
    this.searchCandidateText = `${c.firstName} ${c.lastName}`;
    this.showSuggestions = false;
  }

  savePaiement(): void {
    console.log('Paiement enregistré:', this.newPayment);
    this.searchCandidateText = '';
    this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
  }

  // --- LOGIQUE PLANNING ---
  saveSession(): void { console.log('Séance enregistrée:', this.selectedSession); }
  
  addCandidat(): void { console.log('Candidat ajouté:', this.form); }

  getDisplayName(person: any): string {
    return person ? `${person.firstName} ${person.lastName}` : '';
  }

  onCandidateSearchChange(): void {}
  onInstructorSearchChange(): void {}
  confirmDeletion(): void {}
}