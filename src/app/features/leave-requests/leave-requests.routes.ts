import { Routes } from '@angular/router';
import { leaveDetailGuard } from '../../core/guards/leave-detail-guard';

export const LEAVE_REQUEST_ROUTES: Routes = [
  { path: '', redirectTo: 'my-leaves', pathMatch: 'full' },
  { path: 'apply', loadComponent: () => import('./apply-leave/apply-leave').then(m => m.ApplyLeave) },
  { path: 'my-leaves', loadComponent: () => import('./my-leaves/my-leaves').then(m => m.MyLeaves) },
  // Legacy route: redirect to my-leaves?tab=1 (approval queue tab)
  { path: 'approval-queue', redirectTo: 'my-leaves?tab=1' },
  {
    path: ':id',
    loadComponent: () => import('./leave-detail/leave-detail').then(m => m.LeaveDetail),
    canActivate: [leaveDetailGuard],
  },
];

