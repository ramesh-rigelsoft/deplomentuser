package com.rigel.user.exception;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class TaskException {
	
   
	
//          @ExceptionHandler(value = { IllegalArgumentException.class, IllegalStateException.class })
            @ExceptionHandler(UnauthorizedException.class)
		    public ResponseEntity<Map<String,Object>> unauthorizedException(UnauthorizedException unauthorizedException) {
		        HashMap<String, Object> response=new  HashMap<>();
		        HashMap<String, Object> data=new  HashMap<>();
                response.put("data", data);
        		response.put("status", "UNAUTHORIZED");
				response.put("code", "401");
				response.put("message",unauthorizedException.getMessage());
		        return new ResponseEntity<>(response,HttpStatus.UNAUTHORIZED);
		    }

            @ExceptionHandler(AccessDeniedException.class)
            public ResponseEntity<Map<String, Object>> accessDeniedException(AccessDeniedException ex) {
                HashMap<String, Object> response = new HashMap<>();
                HashMap<String, Object> data = new HashMap<>();
                response.put("data", data);
                response.put("status", "FORBIDDEN");
                response.put("code", "403");
                response.put("message", ex.getMessage() != null ? ex.getMessage() : "Access denied.");
                return new ResponseEntity<>(response, HttpStatus.FORBIDDEN);
            }

            @ExceptionHandler(BadGatewayRequest.class)
		    public ResponseEntity<Map<String,Object>> addTaskException(BadGatewayRequest badGatewayRequest) {
		        HashMap<String, Object> response=new  HashMap<>();		        
		        HashMap<String, Object> data=new  HashMap<>();		        
                response.put("data", data);
        		response.put("status", "BAD_REQUEST");
				response.put("code", "400");
				response.put("message",badGatewayRequest.getMessage());
		        return new ResponseEntity<>(response,HttpStatus.BAD_GATEWAY);
		    }
            
            @ExceptionHandler(TaskTitleException.class)
            public ResponseEntity<Map<String,Object>> taskTitleException(
                    TaskTitleException exception) {

                System.out.println("========== TASK EXCEPTION ==========");
                System.out.println("Message = " + exception.getMessage());

                HashMap<String, Object> response = new HashMap<>();
                HashMap<String, Object> data = new HashMap<>();

                response.put("data", data);
                response.put("status", "BAD_REQUEST");
                response.put("code", "400");
                response.put("message", exception.getMessage());

                System.out.println("Response = " + response);

                return new ResponseEntity<>(response, HttpStatus.BAD_REQUEST);
            }
            
//            @ExceptionHandler(TaskTitleException.class)
//		    public ResponseEntity<Map<String,Object>> taskTitleException(TaskTitleException taskTitleException) {
//		        HashMap<String, Object> response=new  HashMap<>();		        
//		        HashMap<String, Object> data=new  HashMap<>();		        
//                response.put("data", data);
//        		response.put("status", "BAD_REQUEST");
//				response.put("code", "400");
//				response.put("message",taskTitleException.getMessage());
//		        return new ResponseEntity<>(response,HttpStatus.BAD_REQUEST);
//		    }
            
//            @ExceptionHandler(Exception.class)
//		    public ResponseEntity<Map<String,Object>> exception(Exception taskTitleException) {
//		        HashMap<String, Object> response=new  HashMap<>();		        
//		    	response.put("data", "");
//				response.put("status", "INTERNAL_SERVER_ERROR");
//				response.put("code", "500");
//				response.put("message", "Something went wrong");
//		        return new ResponseEntity<>(response,HttpStatus.INTERNAL_SERVER_ERROR);
//		    }
            
            @ExceptionHandler(TaskTitleNotFound.class)
		    public ResponseEntity<Map<String,Object>> taskTitleNotFound(TaskTitleNotFound taskTitleException) {
		        HashMap<String, Object> response=new  HashMap<>();		        
		        HashMap<String, Object> data=new  HashMap<>();		        
                response.put("data", data);
        		response.put("status", "NOT_FOUND");
				response.put("code", "404");
				response.put("message",taskTitleException.getMessage());
		        return new ResponseEntity<>(response,HttpStatus.NOT_FOUND);
		    }
            
            @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
		    public ResponseEntity<Map<String,Object>> nethodNotAllow(HttpRequestMethodNotSupportedException taskTitleException) {
		        HashMap<String, Object> response=new  HashMap<>();		        
		        HashMap<String, Object> data=new  HashMap<>();		        
                response.put("data", data);
        		response.put("status", "METHOD_NOT_ALLOW");
				response.put("code", "405");
				response.put("message",taskTitleException.getMessage());
		        return new ResponseEntity<>(response,HttpStatus.METHOD_NOT_ALLOWED);
		    }
            
            @ExceptionHandler(Exception.class)
		    public ResponseEntity<Map<String,Object>> taskTitleNotFound(Exception exception) {
		        Map<String, Object> response=new  HashMap<>();		        
		        HashMap<String, Object> data=new  HashMap<>();		        
                response.put("data", data);
        		response.put("status", "INTERNAL_SERVER_ERROR");
				response.put("code", "500");
				response.put("message",exception.getMessage());
//				exception.printStackTrace();
		        return new ResponseEntity<>(response,HttpStatus.INTERNAL_SERVER_ERROR);
		    }
            
            @ExceptionHandler(MethodArgumentNotValidException.class)
            public ResponseEntity<Map<String,Object>> methodArgumentNotValidException(MethodArgumentNotValidException methodArgumentNotValidException) {
                HashMap<String, Object> response=new  HashMap<>();		        
                HashMap<String, Object> data=new  HashMap<>();		        
                response.put("data", data);
        		response.put("status", "NOT_ACCEPTABLE");
        		response.put("code", "202");
        		response.put("message",methodArgumentNotValidException.getMessage());
                return new ResponseEntity<>(response,HttpStatus.NOT_ACCEPTABLE);
            }
        	
            
}
