import { Component, OnInit, OnDestroy, ElementRef, viewChild, effect, Inject, PLATFORM_ID, ChangeDetectionStrategy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Subscription } from 'rxjs';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-virtual-classroom',
  standalone: true,
  imports: [],
  templateUrl: './virtual-classroom.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './virtual-classroom.component.css'
})
export class VirtualClassroomComponent implements OnInit, OnDestroy {
  zegoContainer = viewChild<ElementRef>('zegoContainer');


  roomID: string = 'fahmak-classroom-001';
  userID: string = '';
  userName: string = 'Student';

  private zegoInstance: any = null;
  private authSub?: Subscription;
  private routeSub?: Subscription;

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    effect(() => {
      if (isPlatformBrowser(this.platformId) && this.zegoContainer()) {
        this.joinRoom();
      }
    });
  }

  ngOnInit(): void {
    this.routeSub = this.route.queryParams.subscribe(params => {
      if (params['room']) {
        this.roomID = params['room'];
      }
    });

    this.authSub = this.authService.currentUser$.subscribe((user: any) => {
      if (user) {
        this.userID = String(user.userId || this.generateUserID());
        this.userName = `${user.firstName} ${user.lastName}`;
      } else {
        this.userID = this.generateUserID();
        this.userName = 'Guest';
      }
    });
  }

  ngOnDestroy(): void {
    if (this.zegoInstance) {
      this.zegoInstance.destroy();
    }
    this.authSub?.unsubscribe();
    this.routeSub?.unsubscribe();
  }

  private async joinRoom(): Promise<void> {
    if (!this.zegoContainer()) return;

    try {
      const { ZegoUIKitPrebuilt } = await import('@zegocloud/zego-uikit-prebuilt');

      const kitToken = await this.fetchKitToken();
      if (!kitToken) return;

      this.zegoInstance = ZegoUIKitPrebuilt.create(kitToken);

      this.zegoInstance.joinRoom({
        container: this.zegoContainer()!.nativeElement,
        scenario: {
          mode: ZegoUIKitPrebuilt.VideoConference
        },
        showPreJoinView: true,
        turnOnMicrophoneWhenJoining: false,
        turnOnCameraWhenJoining: true,
        showRoomTimer: true,
        showUserList: true,
        showTextChat: true
      });
    } catch (err) {
      console.error('[ZegoCloud] Failed to initialize video conference:', err);
    }
  }

  private generateUserID(): string {
    return 'user_' + Math.random().toString(36).substring(2, 10);
  }
  /**
   * A ZEGOCLOUD Kit Token must be signed on the server. This asks the backend
   * (environment.zegoTokenEndpoint) for one; the ServerSecret never reaches the browser.
   */
  private async fetchKitToken(): Promise<string | null> {
    const endpoint = environment.zegoTokenEndpoint;
    if (!endpoint) {
      console.error('[ZegoCloud] environment.zegoTokenEndpoint is not configured');
      return null;
    }
    const params = new URLSearchParams({
      roomID: this.roomID,
      userID: this.userID,
      userName: this.userName
    });
    const res = await fetch(`${endpoint}?${params.toString()}`, { credentials: 'include' });
    if (!res.ok) {
      console.error('[ZegoCloud] token endpoint failed with status', res.status);
      return null;
    }
    const data = await res.json();
    return data?.token ?? null;
  }

}
