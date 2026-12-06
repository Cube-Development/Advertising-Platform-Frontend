import { ICreatePostForm, POST } from "@entities/project";
import { FC } from "react";
import { UseFormSetValue } from "react-hook-form";
import { useTranslation } from "react-i18next";
import styles from "./styles.module.scss";

interface CommonCommentProps {
  value?: string;
  setValue: UseFormSetValue<ICreatePostForm>;
}

/**
 * Общий комментарий для всех каналов РК. Хранится в форме отдельно
 * и сшивается с комментарием каждого поста при отправке (useUploadPosts):
 * свой комментарий канала не затирается, общий дописывается ниже.
 */
export const CommonComment: FC<CommonCommentProps> = ({ value, setValue }) => {
  const { t } = useTranslation();

  return (
    <div className={styles.wrapper}>
      <div className={styles.head}>
        <p className={styles.title}>
          {t("create_order.create.common_comment.title")}
        </p>
        <p className={styles.hint}>
          {t("create_order.create.common_comment.hint")}
        </p>
      </div>
      <textarea
        value={value ?? ""}
        rows={3}
        maxLength={POST.COMMENT_LENGTH}
        placeholder={t("create_order.create.common_comment.placeholder")}
        onChange={(e) => setValue("commonComment", e.target.value)}
      />
    </div>
  );
};
