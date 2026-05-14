import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule, UpperCasePipe } from '@angular/common';
import { forkJoin } from 'rxjs';

// Services
import { AdminService } from '../../services/admin.service'; 
import { InstructorService } from '../../services/instructor.service';

@Component({
  selector: 'app-gestion-employe',
  standalone: true,
  imports: [
    RouterLink, 
    UpperCasePipe, 
    FormsModule, 
    ReactiveFormsModule, 
    CommonModule
  ],
  templateUrl: './gestion-employe.component.html',
  styleUrl: './gestion-employe.component.scss'
})
export class GestionEmployeComponent implements OnInit {
  employeeForm: FormGroup;
  employees: any[] = [];
  filteredEmployees: any[] = [];
  searchTerm: string = '';

  successMessage = '';
  errorMessage = '';
  isEditMode = false;
  selectedEmployee: any = null; 

  constructor(
    private fb: FormBuilder, 
    private adminService: AdminService,
    private instructorService: InstructorService
  ) {
    // Initialize the form with validation
    this.employeeForm = this.fb.group({
      first_name: ['', Validators.required],
      last_name: ['', Validators.required],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      email: ['', [Validators.required, Validators.email]],
      type: ['instructor', Validators.required] 
    });
  }

  ngOnInit() {
    this.loadEmployees();
  }

  /**
   * Fetches both Admins and Instructors and combines them into one list
   */
  loadEmployees() {
    forkJoin({
      admins: this.adminService.getAll(),
      instructors: this.instructorService.getAll()
    }).subscribe({
      next: (res: any) => {
        // Tag each record with its type to distinguish them in the UI
        const adminList = (res.admins.records || res.admins).map((a: any) => ({ ...a, type: 'admin' }));
        const instructorList = (res.instructors.records || res.instructors).map((i: any) => ({ ...i, type: 'instructor' }));
        
        this.employees = [...adminList, ...instructorList];
        this.filteredEmployees = [...this.employees];
      },
      error: () => this.showError('Erreur de chargement des données.')
    });
  }

  /**
   * Search filter logic
   */
  onSearch() {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) {
      this.filteredEmployees = [...this.employees];
      return;
    }
    this.filteredEmployees = this.employees.filter(e => 
      e.first_name?.toLowerCase().includes(term) || 
      e.last_name?.toLowerCase().includes(term)
    );
  }

  /**
   * Handles both Add and Update operations
   */
  submitForm() {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const { type, ...payload } = this.employeeForm.value;

    if (this.isEditMode) {
      const service = this.selectedEmployee.type === 'admin'
        ? this.adminService
        : this.instructorService;

      service.update(this.selectedEmployee.id, payload).subscribe({
        next: () => this.handleSuccess('Modifié avec succès !'),
        error: (err) => this.showError('Erreur lors de la modification.')
      });

    } else {
      const service = type === 'admin'
        ? this.adminService
        : this.instructorService;

      // Default values for new accounts
      const finalPayload = {
        ...payload,
        password: '123456', // Default temporary password
        driving_school_id: 1 // Default ID for your project
      };

      service.create(finalPayload).subscribe({
        next: () => this.handleSuccess('Ajouté avec succès !'),
        error: (err) => this.showError('Erreur lors de l\'ajout.')
      });
    }
  }

  /**
   * Deletes the selected employee
   */
  deleteEmployee() {
    if (!this.selectedEmployee) return;
    
    const service = this.selectedEmployee.type === 'admin' 
      ? this.adminService 
      : this.instructorService;

    service.delete(this.selectedEmployee.id).subscribe({
      next: () => {
        this.handleSuccess('Supprimé avec succès.');
        this.closeModal('deleteEmployeModal');
      },
      error: () => this.showError('Erreur de suppression.')
    });
  }

  // --- UI Helpers ---

  openAddModal() {
    this.isEditMode = false;
    this.selectedEmployee = null;
    this.employeeForm.reset({ type: 'instructor' });
  }

  openEditModal(emp: any) {
    this.isEditMode = true;
    this.selectedEmployee = emp;
    this.employeeForm.patchValue(emp);
    
    // Manually trigger Bootstrap modal display
    const modalElement = document.getElementById('addEmployeModal');
    if (modalElement) {
      const modal = new (window as any).bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  private handleSuccess(msg: string) {
    this.successMessage = msg;
    this.loadEmployees();
    this.closeModal('addEmployeModal');
    this.hideMessages();
  }

  closeModal(id: string) {
    const modalElement = document.getElementById(id);
    if (modalElement) {
      const modalInstance = (window as any).bootstrap.Modal.getInstance(modalElement);
      if (modalInstance) modalInstance.hide();
    }
  }

  private showError(msg: string) {
    this.errorMessage = msg;
    this.hideMessages();
  }

  private hideMessages() {
    setTimeout(() => { 
      this.successMessage = ''; 
      this.errorMessage = ''; 
    }, 4000);
  }
}