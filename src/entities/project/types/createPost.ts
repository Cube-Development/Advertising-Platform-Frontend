import { PostTypesNum, platformTypesNum } from "@entities/platform";
import { ContentType } from "../config";
import { IChannelLink } from "@entities/channel";
import { ENUM_WALLETS_TYPE } from "@entities/wallet";

export interface PostFormats {
  platform: platformTypesNum;
  post_types: PostTypesNum[];
}
[];

export interface IPostChannel {
  id: string;
  /** Канал заказа: по нему берём форматы из `/channel-page/` */
  channel_id: string;
  /** Текущий формат заказа (код). У канала его уже может не быть — см. format_unavailable */
  format: number;
  avatar: string;
  name: string;
  category: string;
  platform: platformTypesNum;
  post_type: PostTypesNum;
  channel_url: string;
  format_unavailable?: boolean;

  date_from?: string;
  date_to?: string;
  date?: string;
  time_from?: string;
  time_to?: string;
}

export interface IProjectId {
  project_id: string;
}

export interface ICreatePostForm {
  name?: string;
  posts?: ICreatePost[];
  multiposts?: ICreatePost[];
  /** Общий комментарий для всех каналов — сшивается с комментарием каждого поста при отправке */
  commonComment?: string;
  selectedMultiPostId?: string | null;
  datetime: ICreateDate;
  isMultiPost: boolean;
  selectedPostType: PostTypesNum;
  platformFilter: IChannelLink;

  isDownloadPosts: boolean;
  isLoading: boolean;

  wallet_type?: ENUM_WALLETS_TYPE;
  prices?: IOrderPrice[];
}

export interface IOrderPrice {
  avatar: string;
  name: string;
  category: string;
  url: string;
  order_id: string;
  selected_format: {
    format_name: {
      small: string;
      big: string;
    };
    price: number;
  };
}

export interface ICreatePost {
  platform?: number;
  post_type?: PostTypesNum;
  comment?: string;
  media?: File[];
  files?: File[];
  buttons?: IFile[];
  text?: IFile[];
  content?: IFile[];
  order_id?: string;
  /** В режиме уникальных постов: общий id группы каналов с одним и тем же контентом */
  post_group_id?: string;
}

export interface IFile {
  content_type: ContentType;
  content: string;
  url?: string;
  name?: string;
}

export interface ICreateDate extends IProjectId {
  orders: IDatetime[];
}

export interface IDatetime {
  order_id?: string;
  date_from?: string;
  date_to?: string;
  time_from?: string;
  time_to?: string;
  date?: string;
}

export interface DateListProps {
  onChange: (dateList: Date[]) => void;
  startDate?: string[] | string | undefined;
  platform?: platformTypesNum;
}

export interface TimeListProps {
  onChange: (timeList: string[]) => void;
  startTime?: string[] | undefined;
  selectedDate?: string;
  platform?: platformTypesNum;
}

export interface FileProps {
  onChange: (files: File[]) => void;
  currentFiles?: File[];
}
