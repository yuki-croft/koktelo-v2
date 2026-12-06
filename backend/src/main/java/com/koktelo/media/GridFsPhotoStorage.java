package com.koktelo.media;

import com.koktelo.common.error.ApiException;
import com.koktelo.common.error.ErrorCode;
import com.mongodb.MongoException;
import com.mongodb.client.gridfs.model.GridFSFile;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Optional;
import java.util.UUID;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.dao.DataAccessException;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.stereotype.Component;

/**
 * GridFS 저장소(1-Pager 020). 파일은 버킷 photos의 files(정보) · chunks(255KB 조각)에 나뉘어 들어간다.
 * 파일 이름은 사용자 입력을 쓰지 않고 UUID로 둔다. MongoDB에 닿지 못하면 503으로 바꾼다.
 */
@Component
public class GridFsPhotoStorage implements PhotoStorage {

    private final GridFsTemplate gridFs;

    public GridFsPhotoStorage(GridFsTemplate gridFs) {
        this.gridFs = gridFs;
    }

    @Override
    public String store(byte[] bytes, String contentType, Long uploaderId) {
        Document metadata = new Document("uploaderId", uploaderId).append("size", bytes.length);
        try {
            ObjectId id = gridFs.store(new ByteArrayInputStream(bytes), UUID.randomUUID().toString(), contentType,
                    metadata);
            return id.toHexString();
        } catch (DataAccessException | MongoException exception) {
            throw unavailable();
        }
    }

    @Override
    public Optional<StoredPhoto> open(String key) {
        if (!ObjectId.isValid(key)) {
            return Optional.empty();
        }
        try {
            GridFSFile file = gridFs.findOne(byId(key));
            if (file == null) {
                return Optional.empty();
            }
            return Optional.of(new StoredPhoto(gridFs.getResource(file).getInputStream(), file.getLength()));
        } catch (DataAccessException | MongoException | IOException exception) {
            throw unavailable();
        }
    }

    @Override
    public void delete(String key) {
        if (!ObjectId.isValid(key)) {
            return;
        }
        try {
            gridFs.delete(byId(key));
        } catch (DataAccessException | MongoException exception) {
            throw unavailable();
        }
    }

    private static Query byId(String key) {
        return Query.query(Criteria.where("_id").is(new ObjectId(key)));
    }

    private static ApiException unavailable() {
        return new ApiException(ErrorCode.MEDIA_STORAGE_UNAVAILABLE);
    }
}
