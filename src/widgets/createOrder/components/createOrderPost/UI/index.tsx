import { platformTypesStr } from "@entities/platform";
import {
  CreatePostFormData,
  findCommonComment,
  hasTooLongMergedComment,
  ICreatePostForm,
  IManagerOrderPost,
  IPostChannel,
  POST,
  withCommonComment,
  withCommonCommentPreview,
  withoutCommonComment,
} from "@entities/project";
import {
  AddFiles,
  AddMediaFiles,
  ContinueOrder,
  PostButtons,
  PostComment,
  PostFiles,
  PostGenerationForm,
  PostGenerationFormInput,
} from "@features/createOrder";
import { PostIcon } from "@shared/assets";
import { useWindowWidth } from "@shared/hooks";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  useToast,
} from "@shared/ui";
import { ICreateOrderBlur } from "@widgets/createOrder/model";
import clsx from "clsx";
import { Loader, X } from "lucide-react";
import { FC, useEffect, useMemo, useState } from "react";
import { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  CommonComment,
  MultiPostsList,
  PlatformFilter,
  PostSourceTabs,
  PostTypesTabs,
  RenderDisplay,
  TemplatePostsDialog,
  TypeRenderEditor,
  TypeTabs,
  TelegramCollectNotice,
  type PostSource,
} from "../components";
import {
  checkPosts,
  getFormUniquePosts,
  getFormUniversalPost,
  getPlatformIds,
  getPostFormats,
  useGetUniquePosts,
  useGetUniversalPosts,
  useSyncPostsWithCards,
} from "../model";
import styles from "./styles.module.scss";

interface CreateOrderPostProps {
  cards: IPostChannel[];
  posts: IManagerOrderPost[];
  isBlur?: boolean;
  onChangeBlur: (key: keyof ICreateOrderBlur) => void;
  setValue: UseFormSetValue<ICreatePostForm>;
  getValues: UseFormGetValues<ICreatePostForm>;
  formState: ICreatePostForm;
  saveProject: (formData: ICreatePostForm) => Promise<boolean>;
  isSaving?: boolean;
}

export const CreateOrderPost: FC<CreateOrderPostProps> = ({
  cards,
  posts,
  isBlur,
  onChangeBlur,
  setValue,
  getValues,
  formState,
  saveProject,
  isSaving,
}) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const screen = useWindowWidth();

  const [postSource, setPostSource] = useState<PostSource>("manual");
  const [isGenerating, setIsGenerating] = useState(false);
  // У сайта нет макета поста — только ТЗ (комментарий + файлы): шаблоны постов
  // и генерация ИИ к нему не относятся
  const isSite = formState.platformFilter?.type === platformTypesStr.site;
  // Генерация ИИ, выбранная на другой платформе, на сайт не переносится
  const activePostSource: PostSource = isSite ? "manual" : postSource;
  const [generationDraft, setGenerationDraft] =
    useState<Partial<PostGenerationFormInput>>();

  const PLATFORM_IDS = getPlatformIds(cards);
  const PLATFORM_FORMATS = getPostFormats(cards);
  // Общий комментарий имеет смысл, когда каналов несколько. Если он уже есть
  // (например, каналы удалили до одного) — поле тоже видно, чтобы его можно
  // было поправить или стереть: скрытый общий иначе уходил бы на бэк
  const showCommonComment =
    cards.length > 1 || !!formState.commonComment?.trim();
  const dataClassName = clsx(styles.data, {
    [styles.not_multi]: !formState.isMultiPost,
  });
  const POST_TYPE = formState?.selectedMultiPostId
    ? CreatePostFormData.multiposts
    : CreatePostFormData.posts;

  // Превью показывает комментарий так, как он уйдёт блогеру: свой + общий.
  // Сама форма остаётся раздельной — редактор, комментарий канала и шаблоны
  // работают с сырым formState.
  const previewFormState = withCommonCommentPreview(formState);

  useEffect(() => {
    setValue("posts", getFormUniversalPost(cards));
    setValue("multiposts", getFormUniquePosts(cards));
  }, []);

  // Заказы перезапросили (смена формата, удалённый заказ): посты формы и
  // выбор на шаге — под новый список, не теряя введённое
  useSyncPostsWithCards({ cards, getValues, setValue });

  const {
    data: uniquePosts,
    isLoading: isLoadingUnique,
    isMultiPost,
  } = useGetUniquePosts({
    form: formState,
    posts,
    skip: !formState?.multiposts?.length || !posts?.length,
  });

  const { data: universalPosts, isLoading: isLoadingUniversal } =
    useGetUniversalPosts({
      form: { ...formState },
      posts,
      skip: !formState?.posts?.length || !posts?.length,
    });

  // При отправке общий комментарий пришивается к каждому посту после «----».
  // Здесь находим его обратно в постах с бэка: тот же текст после разделителя
  // у всех постов — это общий комментарий, всё выше — свой комментарий канала
  const backendCommonComment = useMemo(
    () => findCommonComment(posts.map((post) => post.comment)),
    [posts],
  );

  useEffect(() => {
    // Не перетираем то, что пользователь уже ввёл в поле сам
    if (backendCommonComment && !getValues("commonComment")) {
      setValue("commonComment", backendCommonComment);
    }
  }, [backendCommonComment]);

  useEffect(() => {
    setValue("isDownloadPosts", isLoadingUniversal);

    if (universalPosts?.length) {
      setValue(
        "posts",
        withoutCommonComment(universalPosts, backendCommonComment),
      );
    }
  }, [isLoadingUniversal, universalPosts, backendCommonComment]);

  useEffect(() => {
    setValue("isDownloadPosts", isLoadingUnique);
    setValue("isMultiPost", isMultiPost);

    if (uniquePosts?.length) {
      setValue(
        "multiposts",
        withoutCommonComment(uniquePosts, backendCommonComment),
      );
    }
  }, [isLoadingUnique, uniquePosts, isMultiPost, backendCommonComment]);

  const handleCheckPosts = async () => {
    const { commonComment } = formState;
    const activePosts = formState.isMultiPost
      ? formState.multiposts
      : formState.posts;

    // Свой комментарий + общий отправятся одним полем — он не должен превысить лимит
    if (
      hasTooLongMergedComment(activePosts, commonComment, POST.COMMENT_LENGTH)
    ) {
      toast({
        variant: "warning",
        title: t("toasts.create_order.post.common_comment_too_long", {
          max: POST.COMMENT_LENGTH,
        }),
      });
      return;
    }

    // Общий комментарий тоже наполняет пост (для сайта комментарий — это ТЗ)
    const isValid = checkPosts(
      {
        ...formState,
        posts: withCommonComment(formState.posts, commonComment),
        multiposts: withCommonComment(formState.multiposts, commonComment),
      },
      setValue,
      onChangeBlur,
      PLATFORM_IDS,
      PLATFORM_FORMATS,
      formState.platformFilter,
      cards,
    );

    if (!isValid) {
      toast({
        variant: "warning",
        title: t("toasts.create_order.post.empty_error"),
      });
    }
  };

  return (
    <div
      id="post"
      className={`container ${isBlur ? "blur" : ""}`}
      {...({ inert: isBlur ? "" : undefined } as any)}
    >
      <div className={styles.wrapper}>
        <div className={styles.content}>
          <div className={styles.top}>
            <div className={styles.title}>
              <span className="gradient_color">2</span>
              <p className="gradient_color">{t("create_order.create.title")}</p>
            </div>
          </div>
          <div className={styles.creating__post}>
            <TypeTabs formState={formState} setValue={setValue} />
            <PlatformFilter
              platforms={PLATFORM_IDS}
              setValue={setValue}
              formats={PLATFORM_FORMATS}
              platformFilter={formState.platformFilter}
            />
            <PostTypesTabs
              selectedPlatform={formState?.platformFilter?.id}
              selectedPostType={formState?.selectedPostType}
              setValue={setValue}
              formats={PLATFORM_FORMATS}
            />
            <div className={dataClassName}>
              {formState.isMultiPost && (
                <MultiPostsList
                  platform={formState.platformFilter?.id}
                  orders={cards}
                  multiposts={formState.multiposts}
                  setValue={setValue}
                  getValues={getValues}
                  selectedMultiPostId={formState?.selectedMultiPostId}
                  selectedPostType={formState?.selectedPostType}
                />
              )}
              <div
                className={clsx(styles.post_data, {
                  [styles.ai_mode]: activePostSource === "ai",
                  [styles.with_telegram_collect]:
                    activePostSource === "manual" &&
                    formState.platformFilter?.type ===
                      platformTypesStr.telegram,
                })}
              >
                {!isSite && (
                  <PostSourceTabs
                    value={postSource}
                    onChange={setPostSource}
                    disabled={isGenerating}
                  />
                )}
                {activePostSource === "manual" &&
                  formState.platformFilter?.type ===
                    platformTypesStr.telegram && (
                    <TelegramCollectNotice
                      projectId={formState.datetime.project_id}
                      isMultiPost={formState.isMultiPost}
                      selectedMultiPostId={formState.selectedMultiPostId}
                      cards={cards}
                      getValues={getValues}
                      setValue={setValue}
                      saveProject={saveProject}
                      isSaving={isSaving}
                    />
                  )}
                {activePostSource === "manual" ? (
                  <>
                    <TypeRenderEditor
                      formState={formState}
                      setValue={setValue}
                      disabled={isGenerating}
                      isStreaming={isGenerating}
                    />
                    <div
                      className={clsx(styles.block__bottom, {
                        [styles.filter]:
                          formState.platformFilter?.type !==
                          platformTypesStr.telegram,
                      })}
                    >
                      <PostFiles
                        AddFiles={AddFiles}
                        AddMediaFiles={AddMediaFiles}
                        setValue={setValue}
                        platformId={formState.platformFilter?.id}
                        formState={formState}
                        type={POST_TYPE}
                      />
                      {formState.platformFilter?.type ===
                        platformTypesStr.telegram && (
                        <PostButtons
                          setValue={setValue}
                          formState={formState}
                          platformId={formState?.platformFilter?.id}
                          type={POST_TYPE}
                        />
                      )}
                      <PostComment
                        placeholder={"create_order.create.comment"}
                        maxLength={POST.COMMENT_LENGTH}
                        rows={4}
                        setValue={setValue}
                        type={POST_TYPE}
                        platformId={formState.platformFilter?.id}
                        formState={formState}
                      />
                    </div>
                  </>
                ) : (
                  <PostGenerationForm
                    formState={formState}
                    setValue={setValue}
                    onStreamingChange={setIsGenerating}
                    onGenerated={() => setPostSource("manual")}
                    draft={generationDraft}
                    onDraftChange={setGenerationDraft}
                  />
                )}
              </div>
              <div className={styles.display}>
                {!isSite && (
                  <TemplatePostsDialog
                    setValue={setValue}
                    formState={formState}
                  />
                )}
                <RenderDisplay formState={previewFormState} />
                {!showCommonComment && (
                  <div className={styles.continue}>
                    <ContinueOrder onClick={handleCheckPosts} />
                  </div>
                )}
              </div>
              <div className={styles.continue_mobile}>
                {!isSite && (
                  <TemplatePostsDialog
                    setValue={setValue}
                    formState={formState}
                  />
                )}
              </div>
              <div className={styles.display_mobile}>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      className={styles.see_post_btn}
                      type="button"
                      disabled={formState?.isDownloadPosts}
                    >
                      <p>{t("create_order.create.see_post_mobile_btn")}</p>
                      <div className={styles.icon}>
                        {formState?.isDownloadPosts ? (
                          <Loader
                            className="animate-spin"
                            stroke="var(--Personal-colors-main)"
                            width={20}
                            height={20}
                          />
                        ) : (
                          <PostIcon />
                        )}
                      </div>
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent
                    className={`max-w-[300px] gap-0 bg-transparent grid items-center justify-center shadow-none border-0 ${
                      screen > 992
                        ? "w-[25vw]"
                        : screen > 768
                          ? "w-[30vw]"
                          : screen > 576
                            ? "w-[35vw]"
                            : screen > 475
                              ? "w-[50vw]"
                              : "w-[60vw]"
                    }`}
                  >
                    <AlertDialogDescription className="sr-only"></AlertDialogDescription>
                    <AlertDialogTitle className="sr-only"></AlertDialogTitle>
                    <div className="relative">
                      <AlertDialogAction className="!bg-transparent absolute -right-[60px] -top-8">
                        <X
                          className={`w-[30px] rounded-full p-2 bg-white cursor-pointer text-black`}
                        />
                      </AlertDialogAction>
                      <RenderDisplay formState={previewFormState} />
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              {!showCommonComment && (
                <div className={styles.continue_mobile}>
                  <ContinueOrder onClick={handleCheckPosts} />
                </div>
              )}
            </div>
            {showCommonComment && (
              // Та же сетка колонок, что у блока поста: общий комментарий — на
              // всю ширину, «Продолжить» под ним в колонке превью
              <div className={clsx(dataClassName, styles.footer)}>
                <div className={styles.footer__comment}>
                  <CommonComment
                    value={formState.commonComment}
                    setValue={setValue}
                  />
                </div>
                <div className={styles.footer__continue}>
                  <ContinueOrder onClick={handleCheckPosts} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
