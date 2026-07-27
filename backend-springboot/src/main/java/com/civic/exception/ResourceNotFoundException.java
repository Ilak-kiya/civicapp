package com.civic.exception;

public class ResourceNotFoundException extends RuntimeException {

    // Constructor for custom message
    public ResourceNotFoundException(String message) {
        super(message);
    }

    // Constructor for resource + id
    public ResourceNotFoundException(String resource, String id) {
        super(resource + " not found with id: " + id);
    }

    // Constructor for resource + field + value
    public ResourceNotFoundException(String resource, String fieldName, String fieldValue) {
        super(String.format("%s not found with %s : '%s'",
                resource, fieldName, fieldValue));
    }
}