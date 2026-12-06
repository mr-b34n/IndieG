export type NotificationType = "comment" | "reply" | "like" | "community" | "mention" | "system" | "follow";

export interface NotificationEntity {
    id: string;
    userId: string;
    type: NotificationType;
    referenceId: string;
    message: string;
    isRead: boolean;
    createdAt: string;
    timestamp?: string | number;
    title?: string;
    avatarUrl?: string;
    link?: string;
}

export type NotificationItem = NotificationEntity;

export interface NotificationState {
    notifications: NotificationItem[];
    addNotification: (
        notification: Partial<NotificationEntity> & {
            type: NotificationType;
            message: string;
        }
    ) => NotificationItem;
    listNotifications: (userId?: string) => NotificationItem[];
    markAsRead: (id: string) => void;
    markAllAsRead: (userId?: string) => void;
    deleteNotification: (id: string) => void;
    clearRead: () => void;
    clearAll: () => void;
    setNotifications: (notifications: NotificationItem[]) => void;
    isOpen?: boolean;
    setIsOpen?: (open: boolean) => void;
    toggleOpen?: () => void;
}
