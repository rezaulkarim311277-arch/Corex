/**
 * Payload-First Security TDD Test Suite for the "Dirty Dozen" Attack Vectors.
 * Designed for execution against the Firebase Rules Unit Testing emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Profile',
    collectionPath: 'users/userA',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      displayName: 'Alice',
      photoURL: '',
      coverURL: '',
      bio: '',
      isOnline: true,
      isPublicProfile: true,
      friendsCount: 0,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'PII Exfiltration by Non-Owner',
    collectionPath: 'users/userA/private/info',
    operation: 'get',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Spoof',
    collectionPath: 'posts/post1',
    operation: 'create',
    auth: { uid: 'userA', email_verified: false },
    payload: {
      authorId: 'userA',
      authorName: 'Alice',
      authorPhoto: '',
      content: 'Spoofed post',
      mediaType: 'none',
      visibility: 'public',
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Post Identity Spoofing',
    collectionPath: 'posts/post2',
    operation: 'create',
    auth: { uid: 'userB', email_verified: true },
    payload: {
      authorId: 'userA',
      authorName: 'Alice',
      authorPhoto: '',
      content: 'Impersonation',
      mediaType: 'none',
      visibility: 'public',
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Oversized ID Poisoning',
    collectionPath: `posts/${'x'.repeat(150)}!`,
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { authorId: 'userA', content: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-Forged Timestamp',
    collectionPath: 'posts/post3',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      authorId: 'userA',
      authorName: 'Alice',
      authorPhoto: '',
      content: 'Backdated post',
      mediaType: 'none',
      visibility: 'public',
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Reaction Counter Tampering Without Subdoc',
    collectionPath: 'posts/post1',
    operation: 'update',
    auth: { uid: 'userB', email_verified: true },
    payload: { likesCount: 9999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Private Post List Scraping',
    collectionPath: 'posts',
    operation: 'list',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unauthorized Messenger Read',
    collectionPath: 'conversations/userA_userB/messages',
    operation: 'list',
    auth: { uid: 'userC', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Friendship Acceptance Hijack',
    collectionPath: 'friendships/userA_userB',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    payload: { status: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Sold Marketplace Modification',
    collectionPath: 'marketplace/item1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    payload: { price: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Comment Text Resource Exhaustion',
    collectionPath: 'posts/post1/comments/c1',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      postId: 'post1',
      authorId: 'userA',
      authorName: 'Alice',
      authorPhoto: '',
      text: 'a'.repeat(5000),
    },
    expected: 'PERMISSION_DENIED',
  },
];
