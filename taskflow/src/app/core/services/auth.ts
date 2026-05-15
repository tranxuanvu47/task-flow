import { Injectable } from '@angular/core';
import { Auth, authState, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, GoogleAuthProvider, signInWithPopup } from '@angular/fire/auth';
import type { User as FirebaseAuthUser } from 'firebase/auth';
import { Firestore, doc, setDoc, getDoc } from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { UserProfile } from '../models/interfaces';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  user$: Observable<UserProfile | null>;

  constructor(private auth: Auth, private firestore: Firestore, private router: Router) {
    this.user$ = authState(this.auth).pipe(
      switchMap((user) => {
        if (user) {
          return this.getUserProfile(user);
        }
        return of(null);
      })
    );
  }

  async updateDisplayName(displayName: string) {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Chưa đăng nhập');
    await updateProfile(u, { displayName });
    await setDoc(doc(this.firestore, 'users', u.uid), { displayName }, { merge: true });
  }

  async register({ email, password, displayName }: any) {
    const credential = await createUserWithEmailAndPassword(this.auth, email, password);
    await updateProfile(credential.user, { displayName });
    const userProfile: UserProfile = {
      uid: credential.user.uid,
      email,
      displayName,
      role: 'member',
      isActive: true,
      createdAt: new Date(),
      notifyOnAssignment: true,
      notifyOnReview: true,
      notifyOnDueDate: true,
      notifyOnMention: true,
    };
    await setDoc(doc(this.firestore, 'users', credential.user.uid), userProfile);
    return credential;
  }

  async login({ email, password }: any) {
    return signInWithEmailAndPassword(this.auth, email, password);
  }

  async googleLogin() {
    const provider = new GoogleAuthProvider();
    const credential = await signInWithPopup(this.auth, provider);
    const userProfile: UserProfile = {
      uid: credential.user.uid,
      email: credential.user.email || '',
      displayName: credential.user.displayName || 'Google User',
      role: 'member',
      isActive: true,
      createdAt: new Date(),
      notifyOnAssignment: true,
      notifyOnReview: true,
      notifyOnDueDate: true,
      notifyOnMention: true,
    };
    // Ensure user profile exists in Firestore
    const userDoc = doc(this.firestore, 'users', credential.user.uid);
    const snapshot = await getDoc(userDoc);
    if (!snapshot.exists()) {
      await setDoc(userDoc, userProfile);
    }
    return credential;
  }

  async logout() {
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }

  private getUserProfile(fireUser: FirebaseAuthUser): Observable<UserProfile | null> {
    const uid = fireUser.uid;
    const userDoc = doc(this.firestore, `users/${uid}`);
    const authDisplay = fireUser.displayName?.trim() || '';
    const authEmail = fireUser.email?.trim() || '';
    const emailLocal = authEmail.includes('@') ? authEmail.split('@')[0]! : authEmail;

    return new Observable((subscriber) => {
      getDoc(userDoc)
        .then((snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as UserProfile;
            const merged: UserProfile = {
              ...data,
              email:
                data.email && data.email !== 'User' ? data.email : authEmail || data.email,
              displayName: mergeDisplayName(data.displayName, authDisplay, emailLocal),
            };
            subscriber.next(merged);
          } else {
            const fallbackProfile: UserProfile = {
              uid,
              email: authEmail,
              displayName: authDisplay || emailLocal || 'Người dùng',
              role: 'member',
              isActive: true,
              createdAt: new Date(),
              notifyOnAssignment: true,
              notifyOnReview: true,
              notifyOnDueDate: true,
              notifyOnMention: true,
            };
            setDoc(userDoc, fallbackProfile).catch((err) => console.log('Auto-repair err:', err));
            subscriber.next(fallbackProfile);
          }
        })
        .catch((err) => {
          console.error('Error fetching user profile:', err);
          subscriber.next(null);
        });
    });
  }
}

function mergeDisplayName(
  firestoreName: string | undefined,
  authName: string,
  emailLocal: string
): string {
  const fs = firestoreName?.trim();
  if (fs && fs !== 'User') return fs;
  if (authName) return authName;
  if (emailLocal) return emailLocal;
  return 'Người dùng';
}
