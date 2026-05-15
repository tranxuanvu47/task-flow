import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

// Firebase
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { environment } from '../environments/environment';

// Material
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { BoardList } from './features/board/board-list/board-list';
import { BoardDetail } from './features/board/board-detail/board-detail';
import { UserManagement } from './features/admin/user-management/user-management';
import { Dashboard } from './features/dashboard/dashboard';
import { TaskDetail } from './features/task-detail/task-detail';
import { Navbar } from './shared/navbar/navbar';
import { Sidebar } from './shared/sidebar/sidebar';
import { TaskDialog } from './shared/task-dialog/task-dialog';
import { ReviewDialog } from './shared/review-dialog/review-dialog';
import { DisplayNameDialog } from './shared/display-name-dialog/display-name-dialog';
import { BoardEditDialog } from './shared/board-edit-dialog/board-edit-dialog';
import { SprintDialog } from './shared/sprint-dialog/sprint-dialog';
import { ShortcutHelpDialog } from './shared/shortcut-help/shortcut-help';
import { MarkdownPipe } from './shared/markdown.pipe';
import { ShareView } from './features/share-view/share-view';

@NgModule({
  declarations: [
    App,
    Login,
    Register,
    BoardList,
    BoardDetail,
    UserManagement,
    Dashboard,
    TaskDetail,
    Navbar,
    Sidebar,
    TaskDialog,
    ReviewDialog,
    DisplayNameDialog,
    BoardEditDialog,
    SprintDialog,
    ShortcutHelpDialog,
    MarkdownPipe,
    ShareView,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    // Material
    MatButtonModule,
    MatCardModule,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatDialogModule,
    MatSelectModule,
    MatMenuModule,
    MatSnackBarModule,
    MatDividerModule,
    DragDropModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatBadgeModule,
    MatButtonToggleModule,
    MatTabsModule,
    MatCheckboxModule,
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    provideFirestore(() => getFirestore()),
  ],
  bootstrap: [App],
})
export class AppModule {}
