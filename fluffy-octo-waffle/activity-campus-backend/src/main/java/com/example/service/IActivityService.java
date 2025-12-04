package com.example.service;

import com.example.entity.Activity;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 *  服务类
 * </p>
 *
 * @author 
 * @since 2025-11-27
 */
public interface IActivityService extends IService<Activity> {

    List<Activity> getAllActivity(String name, Integer userId);

    void create(Activity activity);

    Activity getActivityDetail(Integer id);

    List<Activity> getMyCreateActivity(Integer userId);

    List<Activity> getMyJoinActivity(Integer userId, String auditState);
}
