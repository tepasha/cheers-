/** Спільні типи предметної області: профілі, чати, столики, зустрічі, налаштування та безпека. Дані із зовнішніх джерел додатково перевіряються під час читання. */

export type DrinkType = 
  | 'beer' 
  | 'craft' 
  | 'wine' 
  | 'cocktail' 
  | 'whiskey' 
  | 'cider' 
  | 'shots' 
  | 'non_alcoholic';

export type PaymentEtiquette = 
  | 'not_specified'
  | 'split_50_50' 
  | 'each_for_themselves' 
  | 'i_treat' 
  | 'rounds';

export type MoodType = 
  | 'not_specified'
  | 'chill_talk' 
  | 'coding_it' 
  | 'board_games' 
  | 'bar_crawl' 
  | 'sports_football' 
  | 'deep_philosophy' 
  | 'live_music';

/** Профіль для відображення людини; містить також похідні поля відстані та дружби. */
export interface BuddyProfile {
  id: string;
  name: string;
  age: number;
  avatar: string;
  tagline: string;
  bio: string;
  locationName: string;
  distanceKm: number;
  coordinates: {
    lat: number;
    lng: number;
  };
  preferredDrinks: DrinkType[];
  paymentRule: PaymentEtiquette;
  currentMood: MoodType;
  favoriteBars: string[];
  talkTopics: string[];
  /** Present only when known; discovery does not reveal presence (privacy), so strangers have none */
  online?: boolean;
  /** ISO time the person last had the app open; drives the online dot and the "inactive" mark */
  lastSeenAt?: string;
  /** No visit for a week (computed when the profile arrives): shown as "inactive" instead of being hidden */
  inactive?: boolean;
  activeCheckIn?: {
    barName: string;
    note: string;
    sinceTime: string;
  };
  level?: number;
  levelTitle?: string;
  totalCheckIns?: number;
  isFriend?: boolean;
  friendSince?: string;
}

/** Мінімальні дані учасника для відображення у груповій розмові. */
export interface ChatParticipant {
  id: string;
  name: string;
  avatar: string;
  online?: boolean;
  role?: 'admin' | 'member';
}

/** Локальне повідомлення з типом вмісту, метаданими доставки та необов’язковим зашифрованим payload. */
export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  timestamp: string;
  isMe: boolean;
  type?: 'text' | 'cheers' | 'location_proposal' | 'audio' | 'proposal_response';
  /** For `proposal_response`: the proposal message being answered, and the answer */
  proposalId?: string;
  proposalStatus?: 'accepted' | 'declined';
  audioUrl?: string;
  audioDuration?: number;
  isEncrypted?: boolean;
  cipherPayload?: string;
  isFromCache?: boolean;
  hasPendingWrites?: boolean;
  createdAt?: number;
  deliveryStatus?: 'queued' | 'sending' | 'sent' | 'failed';
  proposalData?: {
    barName: string;
    address: string;
    time: string;
    status: 'pending' | 'accepted' | 'declined';
  };
}

/** Локальна розмова з учасниками, історією й лічильником непрочитаного. */
export interface ChatThread {
  id: string;
  buddy: BuddyProfile;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  messages: Message[];
  isGroup?: boolean;
  groupName?: string;
  groupAvatar?: string;
  groupTopic?: string;
  participants?: ChatParticipant[];
  meetupId?: string;
  createdBy?: string;
  createdAt?: string;
  /** Firebase uids allowed to read this chat (mirrors `chats/{id}.members`) */
  memberIds?: string[];
  /** Cloud `updatedAt` last applied to the preview, to detect new activity */
  updatedAt?: string;
  lastMessageId?: string;
  lastReadMessageId?: string;
}

/** Відкритий столик з автором, місцями та строком завершення. */
export interface HangoutAlert {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  barName: string;
  locationArea: string;
  drinkPreference: string;
  description: string;
  createdAt: string;
  slotsAvailable: number;
  participantsCount: number;
  lat?: number;
  lng?: number;
  distanceKm?: number;
  distanceFormatted?: string;
  isLive?: boolean;
  /** Epoch ms after which the table is gone (4 hours after posting, see logic/lifecycle) */
  expiresAt?: number;
  status?: 'active' | 'closed';
  joinedUsers?: string[];
}

/** Участь або запрошення конкретного користувача до запланованої зустрічі. */
export interface MeetupParticipant {
  userId: string;
  userName: string;
  userAvatar: string;
  role: 'host' | 'member';
  status: 'going' | 'invited' | 'declined';
  joinedAt?: string;
}

/** Запланована подія з організатором, місцем, датою та учасниками. */
export interface GroupMeetup {
  id: string;
  title: string;
  description: string;
  venueName: string;
  venueAddress: string;
  scheduledDate: string;
  scheduledTime: string;
  dateTimeIso?: string;
  drinkPreference?: string;
  maxParticipants: number;
  participants: MeetupParticipant[];
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  status: 'upcoming' | 'ongoing' | 'past' | 'cancelled';
  lat?: number;
  lng?: number;
  distanceKm?: number;
  distanceFormatted?: string;
  createdAt: string;
  /** Epoch ms when the meetup leaves the lists: 24 h after it starts (see logic/lifecycle) */
  endsAt?: number;
  topicTag?: string;
}

/** Обрані умови пошуку людей і текст пошукового запиту. */
export interface FilterSettings {
  maxDistance: number;
  drinks: DrinkType[];
  moods: MoodType[];
  paymentRules: PaymentEtiquette[];
  interests: string[];
  searchQuery?: string;
}

export type ActiveTab = 'discover' | 'map' | 'radar' | 'hangouts' | 'friends' | 'chats' | 'profile';

export type DeviceMode = 'iphone' | 'android' | 'fluid';

export type AppLanguage = 'uk' | 'en';

/** Код мови та її підписи для вибору в інтерфейсі. */
export interface LanguageMeta {
  code: AppLanguage;
  name: string;
  nativeName: string;
  flag: string;
  regionHint: string;
}

/** Результат перевірки територіального обмеження з поясненням для екрана блокування. */
export interface GeoBlockInfo {
  isBlocked: boolean;
  reason: string;
  detectedCountry?: string;
  detectedTimezone?: string;
}

/** Локальне представлення акаунта й сесії; авторитетне джерело входу — Firebase Auth. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  provider: 'google' | 'apple' | 'email' | 'guest';
  googleId?: string;
  isLoggedIn: boolean;
  accessToken?: string;
  joinedAt?: string;
  emailVerified?: boolean;
  sessionExpiresAt?: number;
  lastActiveAt?: number;
  birthDate?: string;
  age?: number;
  serverEligible?: boolean;
  termsVersion?: string;
  tagline?: string;
  bio?: string;
  preferredDrinks?: DrinkType[];
  currentMood?: MoodType;
  paymentRule?: PaymentEtiquette;
}

/** Збережений заклад, прив’язаний до локального списку користувача. */
export interface FavoriteVenueItem {
  id: string;
  name: string;
  area: string;
  category: string;
  lat: number;
  lng: number;
  comment?: string;
  createdAt?: string;
}

export type PushNotificationType = 
  | 'table_seat' 
  | 'chat_message' 
  | 'cheers_toast' 
  | 'hangout_alert'
  | 'friend_added'
  | 'meetup_invite'
  | 'meetup_joined'
  | 'safety_alert'
  | 'system';

/** Запис локального журналу сповіщень із контекстом для переходу. */
export interface PushNotificationItem {
  id: string;
  type: PushNotificationType;
  title: string;
  body: string;
  subtitle?: string;
  timestamp: string;
  createdAt: number;
  avatar?: string;
  venueName?: string;
  chatId?: string;
  buddyId?: string;
  buddyName?: string;
  hangoutId?: string;
  isRead?: boolean;
  actionUrl?: string;
  actionText?: string;
}

/** Налаштування показу та категорій сповіщень користувача. */
export interface PushNotificationSettings {
  soundEnabled: boolean;
  bannerEnabled: boolean;
  webPushEnabled: boolean;
  vibrateEnabled: boolean;
  /** Expo push token of this phone while it is registered for the signed-in account */
  deviceToken?: string;
  /** The one-time "turn on notifications?" question has been asked */
  promptShown?: boolean;
}

/** Опис рівня та порогу XP, потрібного для його досягнення. */
export interface UserLevelInfo {
  level: number;
  title: string;
  badgeEmoji: string;
  minXp: number;
  maxXp: number;
  perk: string;
}

/** Запис активності, за яку розраховується винагорода користувача. */
export interface UserCheckInRecord {
  id: string;
  barName: string;
  area: string;
  timestamp: string;
  pointsEarned: number;
  note?: string;
  buddyName?: string;
  type: 'bar_visit' | 'hangout_join' | 'cheers_toast' | 'meetup_proposal';
}

/** Опис досягнення й поточний стан його відкриття. */
export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  isUnlocked: boolean;
  xpReward: number;
}

/** Прогрес одного користувача: XP, активності та відкриті досягнення. */
export interface UserGamificationState {
  xp: number;
  level: number;
  totalMeetups: number;
  checkIns: UserCheckInRecord[];
  achievements: string[];
}

export type ReportCategory =
  | 'harassment'
  | 'suspicious'
  | 'inappropriate_content'
  | 'underage'
  | 'toxic_behavior'
  | 'spam'
  | 'other';

export type ReportTargetType = 'profile' | 'hangout' | 'checkin' | 'chat' | 'group_meetup';

/** Скарга для модераторів із ціллю, категорією й контекстом подання. */
export interface UserReport {
  id: string;
  reporterId: string;
  reporterName?: string;
  targetId: string;
  targetType: ReportTargetType;
  contextId?: string;
  targetName: string;
  targetAvatar?: string;
  category: ReportCategory;
  categoryTitle: string;
  comment: string;
  timestamp: string;
  createdAt: number;
  status: 'pending' | 'resolved' | 'dismissed';
}

/** Запис блокування з даними профілю для локального списку безпеки. */
export interface BlockedUserRecord {
  userId: string;
  userName: string;
  userAvatar?: string;
  blockedAt: string;
  reason?: string;
  autoBlocked?: boolean;
}


