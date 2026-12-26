"""Persistent online game data. The Atlas user needs readWrite on billionaire."""
from pymongo import MongoClient, timeout
from pymongo.write_concern import WriteConcern


class MongoStore:
    def __init__(self, client, database="billionaire"):
        self.client = client
        db = client.get_database(database, write_concern=WriteConcern("majority"))
        db.command("ping")
        self.players = db.players
        self.receipts = db.match_receipts
        self.spent = db.used_lifelines
        self.players.create_index([("points", -1), ("_id", 1)])
        # Create collections before the first transaction. _id is unique.
        for collection in (self.receipts, self.spent):
            if collection.name not in db.list_collection_names():
                from pymongo.errors import CollectionInvalid
                try:
                    db.create_collection(collection.name)
                except CollectionInvalid:
                    pass

    @classmethod
    def atlas(cls, uri):
        if not uri.startswith("mongodb+srv://"):
            raise ValueError("Expected an Atlas SRV connection string")
        client = MongoClient(uri, tls=True, appname="Billionaire", maxPoolSize=8,
                             serverSelectionTimeoutMS=4500, connectTimeoutMS=4500,
                             socketTimeoutMS=5000, retryWrites=True)
        return cls(client)

    def rename(self, key, name):
        self.players.update_one({"_id": key}, {"$set": {"nickname": name}}, upsert=True)

    def record(self, match, keys, winner, payout):
        def commit(session):
            inserted = self.receipts.update_one(
                {"_id": match}, {"$setOnInsert": {"points": payout if winner is not None else 0}},
                upsert=True, session=session)
            if inserted.upserted_id is None:
                return
            for seat, key in enumerate(keys):
                if key:
                    self.players.update_one({"_id": key},
                        {"$inc": {"points": payout if seat == winner else 0}},
                        upsert=True, session=session)
        with timeout(4), self.client.start_session() as session:
            session.with_transaction(commit, write_concern=WriteConcern("majority"))

    def consume(self, match, seat, kind, ticket):
        # A retry after a lost response can recover this same reservation.
        reservation = {"match": match, "seat": seat, "kind": kind}
        row = self.spent.find_one_and_update({"_id": ticket},
            {"$setOnInsert": reservation}, upsert=True, return_document=True)
        return all(row[k] == value for k, value in reservation.items())

    def leaderboard(self, key):
        def entry(row, rank):
            return dict(name=row.get("nickname","Player"), points=row["points"],
                        mine=row["_id"] == key, rank=rank)
        # Names saved before a first match do not enter the rankings.
        cursor = self.players.find({"points":{"$gte":0}}).sort([("points",-1),("_id",1)]).limit(100)
        top, me, last = [], None, None
        for i, row in enumerate(cursor, 1):
            if row["points"] != last:
                rank, last = i, row["points"]
            item = entry(row,rank)
            if item["mine"]:
                me = item
            top.append(item)
        if key and me is None:
            row = self.players.find_one({"_id":key, "points":{"$gte":0}})
            if row:
                me = entry(row, 1+self.players.count_documents({"points":{"$gt":row["points"]}}))
        return dict(top=top,me=me)
