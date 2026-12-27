package com.pawfriends.dto;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

// One page of a list. Every list endpoint answers with this shape when the caller sends ?page= (0 = first page):
//   {"content":[...], "page":0, "size":12, "totalElements":57, "totalPages":5, "last":false}
// Without ?page= the same endpoint still answers with the plain JSON array, as before.
public record PageDto<T>(List<T> content, int page, int size, long totalElements, int totalPages, boolean last) {

    public static final int DEFAULT_SIZE = 12;
    public static final int MAX_SIZE = 50;      // a caller can never ask for more rows than this in one go

    public static <T> PageDto<T> of(Page<T> p) {
        return new PageDto<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages(), p.isLast());
    }

    // page below 0 -> 0; size missing -> 12; size above 50 -> 50
    public static Pageable request(Integer page, Integer size, Sort sort) {
        int number = page == null || page < 0 ? 0 : page;
        int rows = size == null || size < 1 ? DEFAULT_SIZE : Math.min(size, MAX_SIZE);
        return PageRequest.of(number, rows, sort);
    }
}
