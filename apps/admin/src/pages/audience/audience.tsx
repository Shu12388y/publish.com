import { useEffect, useState, type FormEvent } from "react";
import { Mail, Plus, Tags, Trash2, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sidebar, SidebarLayout } from "@/components/ui/sidebar";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchTopics } from "@/store/topic-slice";
import {
  createSubscriber,
  deleteAllSubscribers,
  deleteSubscribers,
  fetchSubscribers,
  uploadSubscribers,
} from "@/store/subscriber-slice";

const SUBSCRIBERS_PER_PAGE = 20;

function isActiveTopic(status: string) {
  return status.toLowerCase() === "active" || status === "1";
}

function Audience() {
  const dispatch = useAppDispatch();
  const { topics } = useAppSelector((state) => state.topics);
  const {
    subscribers,
    pagination,
    status: subscriberStatus,
    error,
  } = useAppSelector((state) => state.subscribers);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single");
  const [email, setEmail] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedSubscriberIds, setSelectedSubscriberIds] = useState<
    Set<string>
  >(new Set());
  const activeTopics = topics.filter((topic) => isActiveTopic(topic.status));
  const allSubscribersOnPageSelected =
    subscribers.length > 0 &&
    subscribers.every((subscriber) =>
      selectedSubscriberIds.has(subscriber._id),
    );

  useEffect(() => {
    void dispatch(fetchTopics());
  }, [dispatch]);

  useEffect(() => {
    void dispatch(
      fetchSubscribers({ page: 1, limit: SUBSCRIBERS_PER_PAGE }),
    );
  }, [dispatch]);

  const topicName = selectedTopic || activeTopics[0]?.topicName || "";

  async function addSingleSubscriber(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topicName) return;

    try {
      await dispatch(createSubscriber({ email, topic: topicName })).unwrap();
      await dispatch(
        fetchSubscribers({
          page: pagination.page,
          limit: SUBSCRIBERS_PER_PAGE,
        }),
      ).unwrap();
      setSelectedSubscriberIds(new Set());
      setEmail("");
      setSuccessMessage("Subscriber added successfully.");
      setIsAddOpen(false);
    } catch (requestError) {
      console.error("Subscriber creation failed", requestError);
      setSuccessMessage(null);
    }
  }

  async function uploadSubscriberFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !topicName) return;

    try {
      const result = await dispatch(
        uploadSubscribers({ file, topic: topicName }),
      ).unwrap();
      await dispatch(
        fetchSubscribers({
          page: pagination.page,
          limit: SUBSCRIBERS_PER_PAGE,
        }),
      ).unwrap();
      setSelectedSubscriberIds(new Set());
      setFile(null);
      setSuccessMessage(`${result.count} subscribers imported successfully.`);
      setIsAddOpen(false);
    } catch (requestError) {
      console.error("Subscriber upload failed", requestError);
      setSuccessMessage(null);
    }
  }

  async function deleteSelectedSubscribers() {
    const ids = [...selectedSubscriberIds];
    if (
      ids.length === 0 ||
      !window.confirm(
        `Permanently delete ${ids.length} selected subscriber${ids.length === 1 ? "" : "s"}? This cannot be undone.`,
      )
    ) {
      return;
    }

    let deletedCount: number;
    try {
      ({ deletedCount } = await dispatch(deleteSubscribers(ids)).unwrap());
    } catch (requestError) {
      console.error("Subscriber deletion failed", requestError);
      setSuccessMessage(null);
      return;
    }

    setSelectedSubscriberIds(new Set());
    const totalAfterDelete = Math.max(0, pagination.total - deletedCount);
    const lastPageAfterDelete = Math.max(
      1,
      Math.ceil(totalAfterDelete / pagination.limit),
    );
    const pageAfterDelete = Math.min(pagination.page, lastPageAfterDelete);

    try {
      await dispatch(
        fetchSubscribers({
          page: pageAfterDelete,
          limit: SUBSCRIBERS_PER_PAGE,
        }),
      ).unwrap();
    } catch (requestError) {
      console.error("Subscriber list refresh after deletion failed", requestError);
    }
    setSuccessMessage(`${deletedCount} subscribers deleted.`);
  }

  async function deleteAllSubscribersNow() {
    if (
      pagination.total === 0 ||
      !window.confirm(
        `Permanently delete all ${pagination.total} subscribers in your organization? This cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      const { deletedCount } = await dispatch(
        deleteAllSubscribers(),
      ).unwrap();
      setSelectedSubscriberIds(new Set());
      setSuccessMessage(`${deletedCount} subscribers deleted.`);
    } catch (requestError) {
      console.error("Deleting all subscribers failed", requestError);
      setSuccessMessage(null);
    }
  }

  return (
    <SidebarLayout>
      <Sidebar activeItem="Audience" />
      <main className="min-w-0 flex-1 pt-16 md:h-svh md:overflow-y-auto md:pt-0">
        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm text-muted-foreground">Audience</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">
                Subscribers
              </h1>
              <p className="mt-1 text-muted-foreground">
                Manage the people subscribed to your topics.
              </p>
            </div>
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="size-4" />
                  Add subscribers
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-xl">
                <DialogTitle className="font-semibold">
                  Add subscribers
                </DialogTitle>
                <div className="flex border-b">
                  <button
                    className={`flex-1 border-b-2 pb-3 text-sm font-medium transition-colors hover:text-foreground ${
                      activeTab === "single"
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground"
                    }`}
                    type="button"
                    onClick={() => setActiveTab("single")}
                  >
                    Single email
                  </button>
                  <button
                    className={`flex-1 border-b-2 pb-3 text-sm font-medium transition-colors hover:text-foreground ${
                      activeTab === "bulk"
                        ? "border-primary text-foreground"
                        : "border-transparent text-muted-foreground"
                    }`}
                    type="button"
                    onClick={() => setActiveTab("bulk")}
                  >
                    CSV upload
                  </button>
                </div>

                {activeTopics.length === 0 ? (
                  <p className="py-6 text-sm text-muted-foreground">
                    Create an active topic before adding subscribers.
                  </p>
                ) : activeTab === "single" ? (
                  <form
                    className="mt-4 space-y-4"
                    onSubmit={addSingleSubscriber}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="subscriber-email">Email</Label>
                      <Input
                        id="subscriber-email"
                        type="email"
                        placeholder="reader@example.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="subscriber-topic">Topic</Label>
                      <select
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        id="subscriber-topic"
                        value={topicName}
                        onChange={(event) =>
                          setSelectedTopic(event.target.value)
                        }
                      >
                        {activeTopics.map((topic) => (
                          <option key={topic._id} value={topic.topicName}>
                            {topic.topicName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      className="w-full"
                      type="submit"
                      disabled={subscriberStatus === "loading"}
                    >
                      <Mail className="size-4" />
                      Add subscriber
                    </Button>
                  </form>
                ) : (
                  <form
                    className="mt-4 space-y-4"
                    onSubmit={uploadSubscriberFile}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="subscriber-file">CSV file</Label>
                      <Input
                        id="subscriber-file"
                        type="file"
                        accept=".csv,text/csv"
                        onChange={(event) =>
                          setFile(event.target.files?.[0] ?? null)
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bulk-topic">Topic</Label>
                      <select
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        id="bulk-topic"
                        value={topicName}
                        onChange={(event) =>
                          setSelectedTopic(event.target.value)
                        }
                      >
                        {activeTopics.map((topic) => (
                          <option key={topic._id} value={topic.topicName}>
                            {topic.topicName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      className="w-full"
                      type="submit"
                      disabled={subscriberStatus === "loading"}
                    >
                      <Upload className="size-4" />
                      Upload subscribers
                    </Button>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </header>

          {error && (
            <p className="mb-4 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {successMessage && (
            <p className="mb-4 text-sm text-success" role="status">
              {successMessage}
            </p>
          )}

          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="size-4" />
                    All subscribers
                  </CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {pagination.total} subscribers
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedSubscriberIds.size > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={subscriberStatus === "loading"}
                      onClick={() => void deleteSelectedSubscribers()}
                    >
                      <Trash2 className="size-4" />
                      Delete selected ({selectedSubscriberIds.size})
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={
                      pagination.total === 0 ||
                      subscriberStatus === "loading"
                    }
                    onClick={() => void deleteAllSubscribersNow()}
                  >
                    <Trash2 className="size-4 text-destructive" />
                    Delete all
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="w-10 pb-3 pr-3 font-medium">
                      <input
                        aria-label="Select all subscribers on this page"
                        checked={allSubscribersOnPageSelected}
                        className="size-4 rounded border-input accent-accent"
                        disabled={
                          subscribers.length === 0 ||
                          subscriberStatus === "loading"
                        }
                        onChange={(event) =>
                          setSelectedSubscriberIds(
                            event.target.checked
                              ? new Set(
                                  subscribers.map(
                                    (subscriber) => subscriber._id,
                                  ),
                                )
                              : new Set(),
                          )
                        }
                        type="checkbox"
                      />
                    </th>
                    <th className="pb-3 font-medium">Email</th>
                    <th className="pb-3 font-medium">Topic</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Verified</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {subscribers.map((subscriber) => (
                    <tr key={subscriber._id}>
                      <td className="py-4 pr-3">
                        <input
                          aria-label={`Select ${subscriber.email}`}
                          checked={selectedSubscriberIds.has(subscriber._id)}
                          className="size-4 rounded border-input accent-accent"
                          disabled={subscriberStatus === "loading"}
                          onChange={(event) =>
                            setSelectedSubscriberIds((selected) => {
                              const next = new Set(selected);
                              if (event.target.checked) {
                                next.add(subscriber._id);
                              } else {
                                next.delete(subscriber._id);
                              }
                              return next;
                            })
                          }
                          type="checkbox"
                        />
                      </td>
                      <td className="py-4 font-medium">{subscriber.email}</td>
                      <td className="py-4">
                        <span className="inline-flex items-center gap-2 text-muted-foreground">
                          <Tags className="size-4" />
                          {subscriber.topicsubscriber.topicName}
                        </span>
                      </td>
                      <td className="py-4 text-success">
                        {subscriber.isActive ? "Active" : "Inactive"}
                      </td>
                      <td className="py-4 text-muted-foreground">
                        {subscriber.isVerified ? "Yes" : "No"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {subscriberStatus === "loading" && subscribers.length === 0 && (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  Loading subscribers...
                </div>
              )}
              {subscriberStatus !== "loading" && subscribers.length === 0 && (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No subscribers found.
                </div>
              )}
              {pagination.totalPages > 1 && (
                <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    Showing{" "}
                    {(pagination.page - 1) * pagination.limit + 1}–
                    {Math.min(
                      pagination.page * pagination.limit,
                      pagination.total,
                    )}{" "}
                    of {pagination.total}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        pagination.page <= 1 || subscriberStatus === "loading"
                      }
                      onClick={() => {
                        setSelectedSubscriberIds(new Set());
                        void dispatch(
                          fetchSubscribers({
                            page: pagination.page - 1,
                            limit: SUBSCRIBERS_PER_PAGE,
                          }),
                        );
                      }}
                    >
                      Previous
                    </Button>
                    <span className="min-w-20 text-center text-sm text-muted-foreground">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        pagination.page >= pagination.totalPages ||
                        subscriberStatus === "loading"
                      }
                      onClick={() => {
                        setSelectedSubscriberIds(new Set());
                        void dispatch(
                          fetchSubscribers({
                            page: pagination.page + 1,
                            limit: SUBSCRIBERS_PER_PAGE,
                          }),
                        );
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </SidebarLayout>
  );
}

export default Audience;
