import { Subscribers, Topic } from "@publish.com/database/db";

export type UpsertSubscriber = {
  email: string;
  topics: string[];
  organizationId: string;
};

export class SubscriberRepository {
  async findAllByOrganization(
    organizationId: string,
    page: number,
    limit: number,
  ) {
    const filter = { organizationId };
    const [subscribers, total] = await Promise.all([
      Subscribers.find(filter)
        .populate("topicsubscriber", "topicName")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Subscribers.countDocuments(filter),
    ]);

    return { subscribers, total };
  }

  async upsertMany(subscribers: UpsertSubscriber[]) {
    const results = [];
    for (const subscriber of subscribers) {
      const topic = await Topic.findOne({
        organizationID: subscriber.organizationId,
        topicName: subscriber.topics[0],
      })
        .select({ _id: 1 })
        .lean();
      if (!topic) {
        throw new Error("One or more subscriber topics could not be resolved");
      }

      results.push(
        await Subscribers.findOneAndUpdate(
          {
            organizationId: subscriber.organizationId,
            email: subscriber.email,
          },
          {
            $set: { topicsubscriber: topic._id, isActive: true },
            $setOnInsert: {
              email: subscriber.email,
              organizationId: subscriber.organizationId,
              isVerified: true,
            },
          },
          { upsert: true, new: true, runValidators: true },
        ),
      );
    }
    return results;
  }

  deleteManyByOrganization(organizationId: string, subscriberIDs: string[]) {
    return Subscribers.deleteMany({
      organizationId,
      _id: { $in: subscriberIDs },
    });
  }

  deleteAllByOrganization(organizationId: string) {
    return Subscribers.deleteMany({ organizationId });
  }
}
